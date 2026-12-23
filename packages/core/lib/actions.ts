"use server";

import { revalidatePath, updateTag } from "next/cache";
import { and, asc, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { currentTenantId, tenantTag, onPublish } from "@/lib/tenant";
import { requireOwner } from "@/lib/auth";
import { feedInput, httpUrl, linkInput, postInput, settingsInput } from "@/lib/validation";
import { slugify, platformOf } from "@/lib/slug";
import { fetchIconFor, fetchOg, fetchInstagramMedia, storeImageFromUrl } from "@/lib/fetchers";
import { ingestPost } from "@/lib/ingest";
import { sniffImage } from "@/lib/images";
import { assertPublicUrl } from "@/lib/safe-fetch";
import { putPublicFile } from "@/lib/storage";
import { MAX_UPLOAD_BYTES } from "@/lib/image-compress";
import { env } from "@/lib/env";

const { settings, feeds, linksTable, posts } = schema;

export type ActionResult = { ok: true } | { ok: false; error: string; fields?: Record<string, string> };

// After any owner edit: drop that tenant's cached public page (the Data Cache
// entry tagged in `getPublicPage`) so its next visit recomputes the latest
// version, and refresh the admin so the editor reflects the change immediately.
// `updateTag` (vs `revalidateTag`) expires the tag at once with read-your-own-
// writes semantics — it is only valid inside a Server Action, which every
// `publish()` caller is. Every action resolves its tenant up front and passes
// it so only that tenant's cached page is dropped.
function publish(tenantId: string) {
  updateTag(tenantTag(tenantId));
  // Revalidate the whole app's router cache so the editor reflects the change
  // immediately, wherever the admin is mounted — `/admin` on self-host, `/look`
  // (and `/dash/look`) on the platform host. A path that doesn't exist is a no-op.
  revalidatePath("/", "layout");
  onPublish(tenantId); // bust the platform's external (Redis) page cache, if wired
}

function fieldErrors(e: unknown): ActionResult {
  const z = e as { issues?: Array<{ path: PropertyKey[]; message: string }> };
  if (z?.issues) {
    const fields: Record<string, string> = {};
    for (const i of z.issues) fields[String(i.path[0] ?? "")] = i.message;
    return { ok: false, error: "Check the highlighted fields.", fields };
  }
  return { ok: false, error: e instanceof Error ? e.message : "Something went wrong." };
}

function str(fd: FormData, k: string) {
  return (fd.get(k) ?? "").toString();
}

/** Toggle inputs post a hidden "off" followed by "on" when checked; the last value wins. */
function checked(fd: FormData, k: string) {
  const all = fd.getAll(k).map(String);
  return all.length ? all[all.length - 1] === "on" : true;
}

async function uniqueSlug(tenantId: string, base: string, exceptId?: string) {
  const db = await getDb();
  let candidate = base;
  for (let i = 2; i < 100; i++) {
    const hit = await db.query.linksTable.findFirst({
      where: and(eq(linksTable.tenantId, tenantId), eq(linksTable.slug, candidate)),
      columns: { id: true },
    });
    if (!hit || hit.id === exceptId) return candidate;
    candidate = `${base}-${i}`;
  }
  return `${base}-${Date.now()}`;
}

// ---------- links ----------

export async function createLink(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  try {
    await requireOwner();
    const tenantId = await currentTenantId();
    const input = linkInput.parse({
      url: str(fd, "url"),
      title: str(fd, "title"),
      subtitle: str(fd, "subtitle"),
      section: str(fd, "section"),
      display: str(fd, "display") || "card",
      enabled: checked(fd, "enabled"),
      slug: str(fd, "slug"),
      iconEmoji: str(fd, "iconEmoji"),
      imageUrl: str(fd, "imageUrl"),
      imageMode: str(fd, "imageMode") || "icon",
      style: {
        bg: str(fd, "styleBg") || undefined,
        textColor: str(fd, "styleText") || undefined,
        radius: fd.get("styleRadius") ? Number(fd.get("styleRadius")) : undefined,
        animation: str(fd, "styleAnimation") || undefined,
      },
    });
    if (/^https?:/i.test(input.url)) await assertPublicUrl(input.url);
    const db = await getDb();
    const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${linksTable.position}), -1)` }).from(linksTable).where(eq(linksTable.tenantId, tenantId));
    const slug = await uniqueSlug(tenantId, input.slug || slugify(input.title));
    const [row] = await db
      .insert(linksTable)
      .values({
        tenantId,
        url: input.url,
        title: input.title,
        subtitle: input.subtitle || null,
        section: input.section || null,
        display: input.display,
        enabled: input.enabled,
        slug,
        iconEmoji: input.iconEmoji || null,
        imageUrl: input.imageUrl || null,
        imageMode: input.imageMode,
        style: input.style ?? {},
        position: Number(max) + 1,
      })
      .returning({ id: linksTable.id });
    publish(tenantId);
    // Icon fetch after the row exists; a failure leaves the letter tile.
    const iconUrl = await fetchIconFor(row.id, input.url).catch(() => null);
    if (iconUrl) {
      await db.update(linksTable).set({ iconUrl }).where(and(eq(linksTable.tenantId, tenantId), eq(linksTable.id, row.id)));
      publish(tenantId);
    }
    return { ok: true };
  } catch (e) {
    return fieldErrors(e);
  }
}

export async function updateLink(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  try {
    await requireOwner();
    const tenantId = await currentTenantId();
    const id = str(fd, "id");
    const input = linkInput.parse({
      url: str(fd, "url"),
      title: str(fd, "title"),
      subtitle: str(fd, "subtitle"),
      section: str(fd, "section"),
      display: str(fd, "display") || "card",
      enabled: checked(fd, "enabled"),
      slug: str(fd, "slug"),
      iconEmoji: str(fd, "iconEmoji"),
      imageUrl: str(fd, "imageUrl"),
      imageMode: str(fd, "imageMode") || "icon",
      style: {
        bg: str(fd, "styleBg") || undefined,
        textColor: str(fd, "styleText") || undefined,
        radius: fd.get("styleRadius") ? Number(fd.get("styleRadius")) : undefined,
        animation: str(fd, "styleAnimation") || undefined,
      },
    });
    if (/^https?:/i.test(input.url)) await assertPublicUrl(input.url);
    const db = await getDb();
    const existing = await db.query.linksTable.findFirst({ where: and(eq(linksTable.tenantId, tenantId), eq(linksTable.id, id)) });
    if (!existing) return { ok: false, error: "Link not found." };
    const slug = await uniqueSlug(tenantId, input.slug || existing.slug, id);
    await db
      .update(linksTable)
      .set({
        url: input.url,
        title: input.title,
        subtitle: input.subtitle || null,
        section: input.section || null,
        display: input.display,
        enabled: input.enabled,
        slug,
        iconEmoji: input.iconEmoji || null,
        imageUrl: input.imageUrl || null,
        imageMode: input.imageMode,
        style: input.style ?? {},
        updatedAt: new Date(),
      })
      .where(and(eq(linksTable.tenantId, tenantId), eq(linksTable.id, id)));
    publish(tenantId);
    if (existing.url !== input.url || !existing.iconUrl) {
      const iconUrl = await fetchIconFor(id, input.url).catch(() => null);
      if (iconUrl) {
        await db.update(linksTable).set({ iconUrl }).where(and(eq(linksTable.tenantId, tenantId), eq(linksTable.id, id)));
        publish(tenantId);
      }
    }
    return { ok: true };
  } catch (e) {
    return fieldErrors(e);
  }
}

export async function setLinkEnabled(id: string, enabled: boolean): Promise<ActionResult> {
  try {
    await requireOwner();
    const tenantId = await currentTenantId();
    const db = await getDb();
    await db.update(linksTable).set({ enabled, updatedAt: new Date() }).where(and(eq(linksTable.tenantId, tenantId), eq(linksTable.id, id)));
    publish(tenantId);
    return { ok: true };
  } catch (e) {
    return fieldErrors(e);
  }
}

export async function deleteLink(id: string): Promise<ActionResult> {
  try {
    await requireOwner();
    const tenantId = await currentTenantId();
    const db = await getDb();
    await db.delete(linksTable).where(and(eq(linksTable.tenantId, tenantId), eq(linksTable.id, id)));
    publish(tenantId);
    return { ok: true };
  } catch (e) {
    return fieldErrors(e);
  }
}

/** Move a link one step up or down. Positions are renumbered densely. */
export async function moveLink(id: string, dir: "up" | "down"): Promise<ActionResult> {
  try {
    await requireOwner();
    const tenantId = await currentTenantId();
    const db = await getDb();
    const me = await db.query.linksTable.findFirst({ where: and(eq(linksTable.tenantId, tenantId), eq(linksTable.id, id)) });
    if (!me) return { ok: false, error: "Link not found." };
    const siblings = await db
      .select({ id: linksTable.id })
      .from(linksTable)
      .where(eq(linksTable.tenantId, tenantId))
      .orderBy(asc(linksTable.position), asc(linksTable.createdAt));
    const ids = siblings.map((s) => s.id);
    const i = ids.indexOf(id);
    const j = dir === "up" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= ids.length) return { ok: true };
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await db.transaction(async (tx) => {
      for (let k = 0; k < ids.length; k++) {
        await tx.update(linksTable).set({ position: k }).where(and(eq(linksTable.tenantId, tenantId), eq(linksTable.id, ids[k])));
      }
    });
    publish(tenantId);
    return { ok: true };
  } catch (e) {
    return fieldErrors(e);
  }
}

// ---------- settings / avatar ----------

export async function updateSettings(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  try {
    await requireOwner();
    const tenantId = await currentTenantId();
    const input = settingsInput.parse({
      displayName: str(fd, "displayName"),
      bio: str(fd, "bio"),
      tagline: str(fd, "tagline"),
      quote: str(fd, "quote"),
      siteTitle: str(fd, "siteTitle"),
      siteDescription: str(fd, "siteDescription"),
      themeDefault: str(fd, "themeDefault") || "auto",
      footer: str(fd, "footer"),
      layout: str(fd, "layout") || "editorial",
      layoutMobile: str(fd, "layoutMobile") || "classic",
      background: str(fd, "background") || "paths",
      accentLight: str(fd, "accentLight") || "#0e7c66",
      accentDark: str(fd, "accentDark") || "#3ccba8",
      buttonStyle: str(fd, "buttonStyle") || "solid",
      buttonRadius: str(fd, "buttonRadius") || "rounded",
      buttonBg: str(fd, "buttonBg"),
      featuredBg: str(fd, "featuredBg"),
      buttonBorder: str(fd, "buttonBorder") || "thin",
      buttonShadow: str(fd, "buttonShadow") || "none",
      buttonHover: str(fd, "buttonHover") || "lift",
      buttonHoverColor: str(fd, "buttonHoverColor"),
      wallpaper: str(fd, "wallpaper") || "animated",
      wallpaperColor: str(fd, "wallpaperColor"),
      wallpaperColor2: str(fd, "wallpaperColor2"),
      wallpaperImageUrl: str(fd, "wallpaperImageUrl"),
      wallpaperImageDesktopUrl: str(fd, "wallpaperImageDesktopUrl"),
      wallpaperVideoUrl: str(fd, "wallpaperVideoUrl"),
      profileShape: str(fd, "profileShape") || "circle",
      bannerHeight: str(fd, "bannerHeight") || "md",
      logoUrl: str(fd, "logoUrl"),
      fontBody: str(fd, "fontBody"),
      fontHeading: str(fd, "fontHeading"),
      ctaLabel: str(fd, "ctaLabel"),
      leadLinkId: str(fd, "leadLinkId"),
    });
    const db = await getDb();
    const set: Record<string, unknown> = {
      ...input,
      buttonBg: input.buttonBg || null,
      featuredBg: input.featuredBg || null,
      buttonHoverColor: input.buttonHoverColor || null,
      leadLinkId: input.leadLinkId || null,
      updatedAt: new Date(),
    };
    // These fields are owned by their own upload forms (WallpaperImage, banner/logo)
    // and are NOT part of the Look settings form. A Look save must not clobber them:
    // only write each one when the submitted form actually carried it. Otherwise the
    // DB value is preserved (fixes the image background being wiped on every save).
    for (const k of ["wallpaperImageUrl", "wallpaperImageDesktopUrl", "wallpaperColor", "wallpaperColor2", "wallpaperVideoUrl", "logoUrl"] as const) {
      if (fd.has(k)) set[k] = (input[k] as string) || null;
      else delete set[k];
    }
    await db.update(settings).set(set).where(eq(settings.tenantId, tenantId));
    publish(tenantId);
    return { ok: true };
  } catch (e) {
    return fieldErrors(e);
  }
}

export async function setAvatar(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  try {
    await requireOwner();
    const tenantId = await currentTenantId();
    const db = await getDb();
    if (fd.get("clear") === "1") {
      await db.update(settings).set({ avatarUrl: null }).where(eq(settings.tenantId, tenantId));
      publish(tenantId);
      return { ok: true };
    }
    const file = fd.get("avatar");
    if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Pick an image first." };
    if (file.size > 2 * 1024 * 1024) return { ok: false, error: "Keep it under 2 MB." };
    const bytes = new Uint8Array(await file.arrayBuffer());
    const kind = sniffImage(bytes);
    if (!kind || kind.ext === "ico") return { ok: false, error: "Use a PNG, JPEG, GIF or WebP image." };
    const url = await putPublicFile(`avatar/avatar-${Date.now()}.${kind.ext}`, bytes, kind.type);
    await db.update(settings).set({ avatarUrl: url }).where(eq(settings.tenantId, tenantId));
    publish(tenantId);
    return { ok: true };
  } catch (e) {
    return fieldErrors(e);
  }
}

export async function setBanner(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  try {
    await requireOwner();
    const tenantId = await currentTenantId();
    const db = await getDb();
    if (fd.get("clear") === "1") {
      await db.update(settings).set({ bannerUrl: null }).where(eq(settings.tenantId, tenantId));
      publish(tenantId);
      return { ok: true };
    }
    if (fd.get("clearVideo") === "1") {
      await db.update(settings).set({ bannerVideoUrl: null }).where(eq(settings.tenantId, tenantId));
      publish(tenantId);
      return { ok: true };
    }
    const video = fd.get("bannerVideo");
    if (video instanceof File && video.size > 0) {
      if (video.size > 15 * 1024 * 1024) return { ok: false, error: "Keep the video under 15 MB." };
      const ext = video.type === "video/webm" ? "webm" : video.type === "video/quicktime" ? "mov" : "mp4";
      if (!/^video\/(mp4|webm|quicktime)$/.test(video.type)) return { ok: false, error: "Use an MP4, WebM or MOV video." };
      const bytes = new Uint8Array(await video.arrayBuffer());
      const url = await putPublicFile(`banner/banner-${Date.now()}.${ext}`, bytes, video.type);
      await db.update(settings).set({ bannerVideoUrl: url }).where(eq(settings.tenantId, tenantId));
      publish(tenantId);
      return { ok: true };
    }
    const file = fd.get("banner");
    if (file instanceof File && file.size > 0) {
      if (file.size > 5 * 1024 * 1024) return { ok: false, error: "Keep it under 5 MB." };
      const bytes = new Uint8Array(await file.arrayBuffer());
      const kind = sniffImage(bytes);
      if (!kind || kind.ext === "ico") return { ok: false, error: "Use a PNG, JPEG, GIF or WebP image." };
      const url = await putPublicFile(`banner/banner-${Date.now()}.${kind.ext}`, bytes, kind.type);
      await db.update(settings).set({ bannerUrl: url }).where(eq(settings.tenantId, tenantId));
      publish(tenantId);
      return { ok: true };
    }
    const url = str(fd, "url");
    if (url) {
      // Route by extension: a video URL goes to bannerVideoUrl, else the image.
      const isVideo = /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(url);
      await db.update(settings).set(isVideo ? { bannerVideoUrl: url } : { bannerUrl: url }).where(eq(settings.tenantId, tenantId));
      publish(tenantId);
      return { ok: true };
    }
    return { ok: false, error: "Paste a URL or choose a file." };
  } catch (e) {
    return fieldErrors(e);
  }
}

// Background image or GIF ("wallpaper = image"): one for tall screens and an optional
// one for wide screens, each as a file or a URL. The fade (wallpaperDim) and blur are
// saved on every submit.
const WALLPAPER_SLOTS = [
  { column: "wallpaperImageUrl", file: "wallpaper", url: "url", clear: "clear" },
  { column: "wallpaperImageDesktopUrl", file: "wallpaperDesktop", url: "urlDesktop", clear: "clearDesktop" },
] as const;

export async function setWallpaperImage(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  try {
    await requireOwner();
    const tenantId = await currentTenantId();
    const db = await getDb();
    const current = await db.query.settings.findFirst({ where: eq(settings.tenantId, tenantId) });

    const patch: Partial<typeof settings.$inferInsert> = {
      wallpaperBlur: fd.get("wallpaperBlur") === "on" || fd.get("wallpaperBlur") === "1",
    };
    const dim = Number.parseInt(str(fd, "wallpaperDim"), 10);
    if (Number.isFinite(dim)) patch.wallpaperDim = Math.min(80, Math.max(0, dim));

    let cleared = false;
    for (const slot of WALLPAPER_SLOTS) {
      if (fd.get(slot.clear) === "1") {
        patch[slot.column] = null;
        cleared = true;
        continue;
      }
      const file = fd.get(slot.file);
      const url = str(fd, slot.url).trim();
      if (file instanceof File && file.size > 0) {
        if (file.size > MAX_UPLOAD_BYTES) return { ok: false, error: "Keep it under 4 MB." };
        const bytes = new Uint8Array(await file.arrayBuffer());
        const kind = sniffImage(bytes);
        if (!kind || kind.ext === "ico") return { ok: false, error: "Use a PNG, JPEG, GIF or WebP image." };
        patch[slot.column] = await putPublicFile(`wallpaper/bg-${crypto.randomUUID()}.${kind.ext}`, bytes, kind.type);
      } else if (url && url !== current?.[slot.column]) {
        if (!/^https?:\/\/\S+$/i.test(url)) return { ok: false, error: "Use a link that starts with https://" };
        patch[slot.column] = url;
      }
    }

    // Removing the last image goes back to the pattern; removing one of two changes nothing else.
    const left = { ...current, ...patch };
    if (!left.wallpaperImageUrl && !left.wallpaperImageDesktopUrl) patch.wallpaper = "animated";
    else if (!cleared) patch.wallpaper = "image";

    await db.update(settings).set(patch).where(eq(settings.tenantId, tenantId));
    publish(tenantId);
    return { ok: true };
  } catch (e) {
    return fieldErrors(e);
  }
}

// ---------- feeds ----------

export async function upsertFeed(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  try {
    await requireOwner();
    const tenantId = await currentTenantId();
    const id = str(fd, "id");
    const input = feedInput.parse({
      title: str(fd, "title"),
      source: str(fd, "source") || "manual",
      style: str(fd, "style") || "cards",
      enabled: checked(fd, "enabled"),
    });
    const db = await getDb();
    if (id) {
      await db.update(feeds).set(input).where(and(eq(feeds.tenantId, tenantId), eq(feeds.id, id)));
    } else {
      const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${feeds.position}), -1)` }).from(feeds).where(eq(feeds.tenantId, tenantId));
      await db.insert(feeds).values({ ...input, tenantId, position: Number(max) + 1 });
    }
    publish(tenantId);
    return { ok: true };
  } catch (e) {
    return fieldErrors(e);
  }
}

export async function moveFeed(id: string, dir: "up" | "down"): Promise<ActionResult> {
  try {
    await requireOwner();
    const tenantId = await currentTenantId();
    const db = await getDb();
    const rows = await db.select({ id: feeds.id }).from(feeds).where(eq(feeds.tenantId, tenantId)).orderBy(asc(feeds.position));
    const ids = rows.map((r) => r.id);
    const i = ids.indexOf(id);
    const j = dir === "up" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= ids.length) return { ok: true };
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await db.transaction(async (tx) => {
      for (let k = 0; k < ids.length; k++) await tx.update(feeds).set({ position: k }).where(and(eq(feeds.tenantId, tenantId), eq(feeds.id, ids[k])));
    });
    publish(tenantId);
    return { ok: true };
  } catch (e) {
    return fieldErrors(e);
  }
}

export async function deleteFeed(id: string): Promise<ActionResult> {
  try {
    await requireOwner();
    const tenantId = await currentTenantId();
    const db = await getDb();
    await db.delete(feeds).where(and(eq(feeds.tenantId, tenantId), eq(feeds.id, id)));
    publish(tenantId);
    return { ok: true };
  } catch (e) {
    return fieldErrors(e);
  }
}

// ---------- posts ----------

export async function addPostByUrl(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  try {
    await requireOwner();
    const tenantId = await currentTenantId();
    const input = postInput.parse({ feedId: str(fd, "feedId"), url: str(fd, "url"), title: str(fd, "title") });
    const r = await ingestPost({ tenantId, url: input.url, feedId: input.feedId, title: input.title || null });
    publish(tenantId);
    if (!r.ok) return r;
    if (r.duplicate) return { ok: false, error: "That URL is already in this feed." };
    if (r.preview === "blocked" && !input.title) return { ok: false, error: "Saved, but the site blocked the preview fetch — edit the post to add a title." };
    return { ok: true };
  } catch (e) {
    return fieldErrors(e);
  }
}

export async function updatePost(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  try {
    await requireOwner();
    const tenantId = await currentTenantId();
    const id = str(fd, "id");
    const url = httpUrl.parse(str(fd, "url"));
    await assertPublicUrl(url);
    const db = await getDb();
    let imageUrl: string | null = str(fd, "imageUrl") || null;
    const previous = await db.query.posts.findFirst({ where: and(eq(posts.tenantId, tenantId), eq(posts.id, id)), columns: { imageUrl: true } });
    // A pasted external image URL (CDN links expire and block hotlinking): copy it into our storage.
    if (imageUrl && imageUrl !== previous?.imageUrl && /^https?:\/\//i.test(imageUrl) && !imageUrl.startsWith(env.siteUrl) && !imageUrl.startsWith("/")) {
      const stored = await storeImageFromUrl(`posts/${id}-${Date.now()}`, imageUrl).catch(() => null);
      if (stored) imageUrl = stored;
    }
    const file = fd.get("image");
    if (file instanceof File && file.size > 0) {
      if (file.size > 3 * 1024 * 1024) return { ok: false, error: "Keep the image under 3 MB." };
      const bytes = new Uint8Array(await file.arrayBuffer());
      const kind = sniffImage(bytes);
      if (!kind || kind.ext === "ico") return { ok: false, error: "Use a PNG, JPEG, GIF or WebP image." };
      imageUrl = await putPublicFile(`posts/${id}-${Date.now()}.${kind.ext}`, bytes, kind.type);
    }
    await db
      .update(posts)
      .set({
        url,
        platform: platformOf(url),
        title: str(fd, "title").slice(0, 200) || null,
        excerpt: str(fd, "excerpt").slice(0, 400) || null,
        imageUrl,
        enabled: checked(fd, "enabled"),
        autoplay: checked(fd, "autoplay"),
      })
      .where(and(eq(posts.tenantId, tenantId), eq(posts.id, id)));
    publish(tenantId);
    return { ok: true };
  } catch (e) {
    return fieldErrors(e);
  }
}

/** Re-runs the OpenGraph fetch for a post and overwrites title/excerpt/image/date. */
export async function refetchPost(id: string): Promise<ActionResult> {
  try {
    await requireOwner();
    const tenantId = await currentTenantId();
    const db = await getDb();
    const post = await db.query.posts.findFirst({ where: and(eq(posts.tenantId, tenantId), eq(posts.id, id)) });
    if (!post) return { ok: false, error: "Post not found." };
    const og = await fetchOg(post.id, post.url).catch(() => ({ blocked: true }) as const);
    if (og.blocked) return { ok: false, error: "The site blocked the preview fetch. Edit the title and image by hand." };
    await db
      .update(posts)
      .set({ title: og.title ?? post.title, excerpt: og.excerpt ?? post.excerpt, imageUrl: og.imageUrl ?? post.imageUrl, publishedAt: og.publishedAt ?? post.publishedAt, source: "og" })
      .where(and(eq(posts.tenantId, tenantId), eq(posts.id, id)));
    publish(tenantId);
    return { ok: true };
  } catch (e) {
    return fieldErrors(e);
  }
}

export async function deletePost(id: string): Promise<ActionResult> {
  try {
    await requireOwner();
    const tenantId = await currentTenantId();
    const db = await getDb();
    await db.delete(posts).where(and(eq(posts.tenantId, tenantId), eq(posts.id, id)));
    publish(tenantId);
    return { ok: true };
  } catch (e) {
    return fieldErrors(e);
  }
}

/** Pulls the latest media for a feed with source = instagram_graph. */
export async function syncInstagram(feedId: string): Promise<ActionResult> {
  try {
    await requireOwner();
    const tenantId = await currentTenantId();
    if (!env.instagramToken) return { ok: false, error: "Set INSTAGRAM_ACCESS_TOKEN first (Creator/Business account)." };
    const media = await fetchInstagramMedia(env.instagramToken);
    const db = await getDb();
    // Confirm the target feed belongs to this tenant before writing posts to it.
    const feed = await db.query.feeds.findFirst({ where: and(eq(feeds.tenantId, tenantId), eq(feeds.id, feedId)), columns: { id: true } });
    if (!feed) return { ok: false, error: "Feed not found." };
    let i = 0;
    for (const m of media) {
      const existing = await db.query.posts.findFirst({ where: and(eq(posts.tenantId, tenantId), eq(posts.feedId, feedId), eq(posts.externalId, m.id)), columns: { id: true } });
      const values = {
        tenantId,
        feedId,
        url: m.permalink,
        platform: "instagram" as const,
        excerpt: (m.caption ?? "").slice(0, 400) || null,
        imageUrl: m.media_type === "VIDEO" ? (m.thumbnail_url ?? null) : (m.media_url ?? null),
        publishedAt: new Date(m.timestamp),
        source: "instagram_graph" as const,
        externalId: m.id,
        position: i++,
      };
      if (existing) await db.update(posts).set(values).where(and(eq(posts.tenantId, tenantId), eq(posts.id, existing.id)));
      else await db.insert(posts).values(values);
    }
    publish(tenantId);
    return { ok: true };
  } catch (e) {
    return fieldErrors(e);
  }
}
