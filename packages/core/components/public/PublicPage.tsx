/* eslint-disable @next/next/no-img-element */
import { badgeToneStyle } from "@/lib/badge";
import { Fragment } from "react";
import type { Feed, Link, Post, Settings } from "@/lib/db/schema";
import { Background } from "./Background";
import { Customize, customMainProps } from "./Customize";
import { ProfileHeader } from "./ProfileHeader";
import { ThemeToggle } from "./ThemeToggle";
import { CopyButton } from "./CopyButton";
import { LinkIcon } from "./Icon";
import { hostOf } from "@/lib/slug";
import { embedFor } from "@/lib/embed";
import { Carousel } from "./Carousel";
import { ShareCard } from "./ShareCard";
import { MadeBy } from "./MadeBy";
import { T } from "@/components/Texts";

export type PageData = { settings: Settings; feeds: Feed[]; links: Link[]; posts: Post[]; qrSvg: string; siteUrl: string };

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="text-xs font-semibold uppercase tracking-[0.08em] text-muted pt-2 px-1">{children}</div>;
}

/** The outline of one link, in the two widths of the page's look. */
const LINE_PX: Record<string, string> = { none: "0px", thin: "1px", thick: "2.5px" };

/** `tile` = narrow grid cell: icon above a two-line title, no copy button. */
export function Card({ link, featured, goBase = "", compact = false, tile = false }: { link: Link; featured: boolean; goBase?: string; compact?: boolean; tile?: boolean }) {
  const href = `${goBase}/go/${link.slug}`;
  // Per-link visual overrides (empty {} = inherit the page's global look).
  const st = (link.style ?? {}) as { bg?: string; textColor?: string; radius?: number; border?: string; borderWidth?: string; animation?: string; badge?: string; badgeTone?: string; badgePos?: string; badgeStyle?: string; icon?: string };
  const hideIcon = st.icon === "none"; // render the link with no icon tile (text only)
  const bg = link.imageMode === "background" && link.imageUrl ? link.imageUrl : null;
  // Painted by .cz-own-bg (Customize.tsx): the page-wide button rules are !important,
  // so a plain inline background would lose to them.
  const ownBg = bg ? `url("${bg}") center / cover` : st.bg;
  const styleVars: React.CSSProperties = {
    ...(ownBg ? { ["--own-bg" as string]: ownBg } : {}),
    ...(st.textColor ? { color: st.textColor } : {}),
    ...(st.radius != null ? { borderRadius: st.radius } : {}),
    ...(st.border ? { borderColor: st.border } : {}),
    ...(st.borderWidth && LINE_PX[st.borderWidth] ? { borderWidth: LINE_PX[st.borderWidth] } : {}),
    ...(bg ? { color: st.textColor || "#fff" } : {}),
  };
  const anim = ["shine", "glow", "shake", "pulse", "bounce"].includes(st.animation ?? "") ? `lk-anim lk-${st.animation}` : "";
  const badge = typeof st.badge === "string" ? st.badge.trim().slice(0, 10) : "";
  const minH = featured ? "min-h-[72px]" : compact ? "min-h-11" : "min-h-14";
  // Badge placement + direction. pos = which corner; style = pill (corner chip),
  // ribbon (angled corner banner) or inline (a chip in the content flow).
  const badgePos = (["tl", "tr", "bl", "br"].includes(st.badgePos ?? "") ? st.badgePos : "tl") as "tl" | "tr" | "bl" | "br";
  const badgeStyle = (["pill", "ribbon", "inline"].includes(st.badgeStyle ?? "") ? st.badgeStyle : "pill") as "pill" | "ribbon" | "inline";
  const badgeColors = badgeToneStyle(st.badgeTone);
  const pillCorner = { tl: "top-1.5 left-1.5", tr: "top-1.5 right-1.5", bl: "bottom-1.5 left-1.5", br: "bottom-1.5 right-1.5" }[badgePos];
  const ribbonCorner = {
    tl: "top-[9px] -left-[32px] -rotate-45",
    tr: "top-[9px] -right-[32px] rotate-45",
    bl: "bottom-[9px] -left-[32px] rotate-45",
    br: "bottom-[9px] -right-[32px] -rotate-45",
  }[badgePos];
  // A corner pill reserves space on its side so it never covers the content.
  const badgeReserve = badge && badgeStyle === "pill" ? (badgePos[0] === "t" ? "pt-5" : "pb-5") : "";
  // A ribbon cuts across its corner: on the left the row starts after it (icon), on
  // the right the copy button moves in.
  const padLeft = badge && badgeStyle === "ribbon" && badgePos[1] === "l" && !tile ? "pl-12" : "pl-3.5";
  const padRight = badge && badgeStyle === "ribbon" && badgePos[1] === "r" && !tile ? "pr-5" : "";
  return (
    <div
      style={styleVars}
      className={`card-hover cz-radius cz-surface ${ownBg ? "cz-own-bg" : ""} relative flex items-stretch overflow-hidden rounded-2xl border ${anim} ${featured ? "cz-featured bg-accent-soft border-accent" : "bg-card border-line"} ${minH} ${padRight}`}
    >
      {bg ? <div aria-hidden className="absolute inset-0 bg-black/35" /> : null}
      {badge && badgeStyle === "pill" ? (
        <span
          className={`pointer-events-none absolute ${pillCorner} z-10 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase leading-none tracking-wide shadow-sm`}
          style={badgeColors}
        >
          {badge}
        </span>
      ) : null}
      {badge && badgeStyle === "ribbon" ? (
        <span
          className={`pointer-events-none absolute ${ribbonCorner} z-10 w-[108px] text-center text-[9px] font-bold uppercase leading-none tracking-wide py-1 shadow`}
          style={badgeColors}
        >
          {badge}
        </span>
      ) : null}
      <a href={href} rel="noopener" className={`relative flex-1 min-w-0 flex items-center ${tile ? `flex-col justify-center gap-2 px-3 text-center ${badge && badgeStyle === "pill" ? (badgePos[0] === "t" ? "pt-7 pb-3" : "pt-3 pb-7") : "py-3"}` : `gap-3 ${badgeReserve} ${padLeft} pr-2 ${featured ? "py-3" : compact ? "py-1.5" : "py-2"}`}`}>
        {hideIcon ? null : link.imageMode === "thumbnail" && link.imageUrl ? (
          <img src={link.imageUrl} alt="" className="w-11 h-11 rounded-xl object-cover shrink-0" loading="lazy" referrerPolicy="no-referrer" />
        ) : (
          <LinkIcon title={link.title} iconUrl={link.iconUrl} iconEmoji={link.iconEmoji} url={link.url} />
        )}
        <span className={`flex flex-col min-w-0 ${tile ? "w-full items-center" : ""}`}>
          {badge && badgeStyle === "inline" ? (
            <span className="mb-1 inline-flex w-fit items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase leading-none tracking-wide shadow-sm" style={badgeColors}>
              {badge}
            </span>
          ) : null}
          <span className={`font-semibold leading-snug ${tile ? "line-clamp-2 max-w-full break-words text-[15px]" : featured ? "text-[17px]" : "text-base"}`}>{link.title}</span>
          {link.subtitle ? <span className={`text-[13px] leading-[18px] ${tile ? "line-clamp-2 max-w-full break-words" : "truncate"} ${bg ? "text-white/80" : st.textColor ? "opacity-75" : "text-muted"}`}>{link.subtitle}</span> : null}
        </span>
      </a>
      {tile ? null : <CopyButton url={link.url} campaign={link.slug} label={link.title} />}
    </div>
  );
}

function PostCard({ post }: { post: Post }) {
  const platform = post.platform === "linkedin" ? "LinkedIn" : post.platform === "instagram" ? "Instagram" : hostOf(post.url);
  const date = post.publishedAt ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(post.publishedAt) : null;
  return (
    <a href={post.url} target="_blank" rel="noopener noreferrer" className="card-hover flex gap-3 rounded-2xl border border-line bg-card p-3">
      <div className="w-14 h-14 rounded-xl bg-tile shrink-0 overflow-hidden flex items-center justify-center text-muted">
        {post.imageUrl ? <img src={post.imageUrl} alt="" className="w-full h-full object-cover" loading="lazy" referrerPolicy="no-referrer" /> : <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 15l5-5 4 4 3-3 6 6" /></svg>}
      </div>
      <span className="flex flex-col gap-1 min-w-0">
        <span className="text-sm leading-5 line-clamp-2">{post.title || post.excerpt || post.url}</span>
        <span className="text-xs text-muted"><b className="text-ink">{platform}</b>{date ? ` · ${date}` : ""}</span>
      </span>
    </a>
  );
}

function PostGrid({ posts }: { posts: Post[] }) {
  return (
    <div className="grid grid-cols-3 gap-1.5">
      {posts.map((p) => (
        <a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer" aria-label={p.title || p.excerpt || "Post"} className="aspect-square rounded-xl bg-tile overflow-hidden flex items-center justify-center text-muted">
          {p.imageUrl ? <img src={p.imageUrl} alt="" className="w-full h-full object-cover" loading="lazy" referrerPolicy="no-referrer" /> : <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 15l5-5 4 4 3-3 6 6" /></svg>}
        </a>
      ))}
    </div>
  );
}

/** A single feed entry: a playable YouTube/Spotify embed when the URL supports it, else a post card. */
function FeedItem({ post, bleed = true }: { post: Post; bleed?: boolean }) {
  const em = embedFor(post.url);
  const bleedCls = bleed ? "-mx-4 sm:mx-0" : "";
  if (em?.provider === "youtube") {
    const src = post.autoplay ? `${em.src}?autoplay=1&mute=1&playsinline=1` : em.src;
    return (
      <div className={`${bleedCls} overflow-hidden sm:rounded-2xl border-y sm:border border-line bg-black`}>
        <iframe src={src} title={post.title || em.title} loading="lazy" allow="autoplay; accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen className="block w-full aspect-video" />
      </div>
    );
  }
  if (em?.provider === "spotify") {
    // Full-bleed on mobile: Spotify collapses to its compact "preview" player when the
    // iframe is too narrow, so give it the full screen width on small devices.
    return (
      <div className={bleedCls}>
        <iframe src={em.src} title={post.title || em.title} loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" className="block w-full sm:rounded-2xl border-0" style={{ height: em.height }} />
      </div>
    );
  }
  return <PostCard post={post} />;
}

/** Big hero card for the first item of a "showcase" feed (used when it is not an embed). */
function BigPostCard({ post }: { post: Post }) {
  return (
    <a href={post.url} target="_blank" rel="noopener noreferrer" className="card-hover block rounded-2xl border border-line bg-card overflow-hidden">
      <div className="aspect-[16/10] bg-tile overflow-hidden flex items-center justify-center text-muted">
        {post.imageUrl ? <img src={post.imageUrl} alt="" className="w-full h-full object-cover" loading="lazy" referrerPolicy="no-referrer" /> : <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 15l5-5 4 4 3-3 6 6" /></svg>}
      </div>
      <div className="flex items-center justify-between gap-2 px-3.5 py-3">
        <span className="text-[15px] font-semibold line-clamp-1">{post.title || post.excerpt || hostOf(post.url)}</span>
      </div>
    </a>
  );
}

/** Renders a feed in its chosen layout: list, grid, carousel or showcase. */
function FeedBlock({ feed, items }: { feed: Feed; items: Post[] }) {
  let body: React.ReactNode;
  if (feed.style === "grid") {
    body = <PostGrid posts={items} />;
  } else if (feed.style === "carousel") {
    body = <Carousel>{items.map((p) => <FeedItem key={p.id} post={p} bleed={false} />)}</Carousel>;
  } else if (feed.style === "showcase") {
    const [first, ...rest] = items;
    body = (
      <div className="flex flex-col gap-2.5">
        {embedFor(first.url) ? <FeedItem post={first} /> : <BigPostCard post={first} />}
        {rest.map((p) => <FeedItem key={p.id} post={p} />)}
      </div>
    );
  } else {
    body = <div className="flex flex-col gap-2.5">{items.map((p) => <FeedItem key={p.id} post={p} />)}</div>;
  }
  return (
    <div className="flex flex-col gap-2.5">
      <SectionLabel>{feed.title}</SectionLabel>
      {body}
    </div>
  );
}

/**
 * Links grouped by section label (in position order), then feeds. Shared by both
 * layouts. An optional `slot` (a ReactNode supplied by the host app) can be
 * interleaved among the link cards at `slotPosition` — the engine stays generic:
 * it only renders "a node at a point in the ordered list", with no idea what it is.
 */
/** An optional host-supplied node to interleave among the cards at a position. */
export type InlineSlot = { node: React.ReactNode; position: number };

export function PublicBody({
  feeds,
  links,
  posts,
  excludeLinkId,
  slots,
  goBase = "",
}: Pick<PageData, "feeds" | "links" | "posts"> & {
  excludeLinkId?: string | null;
  slots?: InlineSlot[];
  goBase?: string;
}) {
  const cards = links.filter((l) => l.display !== "icon" && l.id !== excludeLinkId);
  const sections: { name: string | null; items: Link[] }[] = [];
  for (const l of cards) {
    const last = sections[sections.length - 1];
    if (last && last.name === (l.section || null)) last.items.push(l);
    else sections.push({ name: l.section || null, items: [l] });
  }
  // Interleave each slot before the first card whose position ≥ the slot's; any
  // slots past the last card fall to the end. A single ordered pass over the cards.
  const sorted = [...(slots ?? [])].sort((a, b) => a.position - b.position);
  let si = 0;
  const before = (cardPos: number) => {
    const out: React.ReactNode[] = [];
    while (si < sorted.length && sorted[si].position <= cardPos) out.push(<Fragment key={`slot-${si}`}>{sorted[si++].node}</Fragment>);
    return out;
  };
  return (
    <>
      {sections.map((s, i) => (
        <div key={i} className="flex flex-col gap-2.5">
          {s.name ? <SectionLabel>{s.name}</SectionLabel> : null}
          {s.items.map((l) => (
            <Fragment key={l.id}>
              {before(l.position)}
              <Card link={l} featured={l.display === "featured"} goBase={goBase} />
            </Fragment>
          ))}
        </div>
      ))}
      {si < sorted.length ? (
        <div className="flex flex-col gap-2.5">
          {sorted.slice(si).map((x, k) => <Fragment key={`slot-end-${k}`}>{x.node}</Fragment>)}
        </div>
      ) : null}
      {feeds.map((f) => {
        const items = posts.filter((p) => p.feedId === f.id && p.enabled);
        if (!items.length) return null;
        return <FeedBlock key={f.id} feed={f} items={items} />;
      })}
      {!cards.length && !feeds.length && !sorted.length ? <p className="text-center text-muted text-sm"><T>Nothing here yet. Add links in /admin.</T></p> : null}
    </>
  );
}

export function Socials({ links, goBase = "" }: { links: Link[]; goBase?: string }) {
  const socials = links.filter((l) => l.display === "icon");
  if (!socials.length) return null;
  return (
    <div className="flex justify-center gap-3 flex-wrap">
      {socials.map((s) => (
        <a key={s.id} href={`${goBase}/go/${s.slug}`} aria-label={s.title} title={s.title} className="w-11 h-11 rounded-full bg-card border border-line flex items-center justify-center text-ink overflow-hidden">
          <LinkIcon title={s.title} iconUrl={s.iconUrl} iconEmoji={s.iconEmoji} url={s.url} size={44} round />
        </a>
      ))}
    </div>
  );
}

export function PublicPage({
  settings,
  feeds,
  links,
  posts,
  qrSvg,
  siteUrl,
  forceLayout,
  slots,
  floatSlots,
  goBase = "",
  bioTabs,
  credit,
}: PageData & { forceLayout?: string; slots?: InlineSlot[]; floatSlots?: React.ReactNode[]; goBase?: string; bioTabs?: React.ReactNode; /** The author credit; see MadeBy. */ credit?: boolean }) {
  const activeLayout = forceLayout ?? settings.layout;
  const fullBleed = ["hero", "banner", "callout"].includes(activeLayout);
  const share = (
    <div className={fullBleed ? "absolute top-4 right-4 z-20 flex gap-2.5" : "flex justify-end gap-2.5"}>
      <ShareCard url={siteUrl} qrSvg={qrSvg} name={settings.displayName} bio={settings.bio} avatarUrl={settings.avatarUrl} initials={initials(settings.displayName)} />
      {settings.themeDefault === "auto" ? <ThemeToggle /> : null}
    </div>
  );
  return (
    <main {...customMainProps(settings)} className="relative flex-1 overflow-clip" data-theme-default={settings.themeDefault}>
      <script dangerouslySetInnerHTML={{ __html: `(function(){var d=${JSON.stringify(settings.themeDefault)};var e=document.documentElement;e.setAttribute('data-theme-default',d);if(d==='dark'||d==='light'){e.setAttribute('data-theme',d);try{localStorage.removeItem('theme');}catch(x){}}})();` }} />
      <Customize settings={settings} />
      <Background variant={settings.background} wallpaper={settings.wallpaper} imageUrl={settings.wallpaperImageUrl} imageDesktopUrl={settings.wallpaperImageDesktopUrl} dim={settings.wallpaperDim} blur={settings.wallpaperBlur} />
      <div className="relative z-10 mx-auto w-full max-w-[640px] pb-10 flex flex-col gap-5 md:gap-6">
        {fullBleed ? (
          <ProfileHeader settings={settings} share={share} layout={activeLayout} />
        ) : (
          <div className="px-4 pt-5 md:px-6 md:pt-8 flex flex-col gap-5 md:gap-6">
            {share}
            <ProfileHeader settings={settings} layout={activeLayout} />
          </div>
        )}
        <div className="px-4 md:px-6 flex flex-col gap-5 md:gap-6">
          {/* Socials stay above the tab bar and visible on every tab (part of the
              identity header, like the avatar). bioTabs (platform) renders tab radios
              + bar + card panels as siblings; its CSS toggles [data-bio-home] (the page
              body) vs each panel. No tabs → body renders flat. */}
          <Socials links={links} goBase={goBase} />
          {bioTabs}
          {bioTabs ? (
            <div data-bio-home className="flex flex-col gap-5 md:gap-6">
              <PublicBody feeds={feeds} links={links} posts={posts} slots={slots} goBase={goBase} />
            </div>
          ) : (
            <PublicBody feeds={feeds} links={links} posts={posts} slots={slots} goBase={goBase} />
          )}
          <MadeBy footer={settings.footer || null} credit={credit} />
        </div>
      </div>
      {floatSlots?.length ? (
        <div className="fixed bottom-5 right-5 z-30 flex flex-col items-end gap-3">{floatSlots.map((n, i) => <Fragment key={i}>{n}</Fragment>)}</div>
      ) : null}
    </main>
  );
}
