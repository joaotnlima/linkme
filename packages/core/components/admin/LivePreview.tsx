"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { Feed, Link, Post, Settings } from "@/lib/db/schema";
import { fontStack, googleFamilies, googleFontsHref } from "@/lib/font-options";
import { Background } from "@/components/public/Background";
import { OWN_BG_CSS } from "@/components/public/Customize";
import { LinkIcon } from "@/components/public/Icon";
import { hostOf } from "@/lib/slug";
import { badgeToneStyle } from "@/lib/badge";
import { surfaceCss, textOn } from "@/lib/contrast";
import { useTexts } from "@/components/Texts";

type Form = Record<string, string>;

const SHAPE: Record<string, string> = { circle: "rounded-full", rounded: "rounded-2xl", squircle: "rounded-[32%]", burst: "cz-burst" };

const LIGHT = { "--bg": "#f4f3ef", "--card": "#ffffff", "--line": "#e2e0d8", "--ink": "#16161a", "--muted": "#5f5e58", "--tile": "#e9e7e0", "--bg-stroke": "#8a8880", "--bg-opacity": "0.32" } as Record<string, string>;
const DARK = { "--bg": "#121214", "--card": "#1c1c20", "--line": "#2a2a30", "--ink": "#eceae4", "--muted": "#a3a19a", "--tile": "#2a2a30", "--bg-stroke": "#8c8a83", "--bg-opacity": "0.38" } as Record<string, string>;

const HEX = /^#[0-9a-fA-F]{6}$/;
const firstHex = (...vals: (string | null | undefined)[]) => vals.find((v) => HEX.test(v ?? "")) as string;

// Live, desktop-only preview of the public page. Reads the Look form on every
// keystroke so owners see design changes before saving. Screens without that form
// (the Pages builder) show the saved settings. A host that owns the page body passes
// its real public components as `body` (null = empty page): they replace the simplified
// link list and render at phone scale, with clicks disabled.
export function LivePreview({ settings, links, feeds = [], posts = [], body, extras, floatExtras, profileUrl, full }: { /** without the drawn phone, at the size of the screen it is on */ full?: boolean; settings: Settings; links: Link[]; feeds?: Feed[]; posts?: Post[]; body?: ReactNode; extras?: ReactNode; floatExtras?: ReactNode; profileUrl?: string }) {
  const t = useTexts();
  const [f, setF] = useState<Form>({});
  const [dark, setDark] = useState(settings.themeDefault === "dark");
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");

  useEffect(() => {
    const form = document.getElementById("look-form") as HTMLFormElement | null;
    if (!form) return;
    const read = () => {
      const fd = new FormData(form);
      const o: Form = {};
      for (const [k, v] of fd.entries()) if (typeof v === "string") o[k] = v;
      setF(o);
    };
    read();
    form.addEventListener("input", read);
    form.addEventListener("change", read);
    return () => { form.removeEventListener("input", read); form.removeEventListener("change", read); };
  }, []);

  const name = f.displayName ?? settings.displayName;
  const tagline = f.tagline ?? settings.tagline ?? "";
  const bio = f.bio ?? settings.bio ?? "";
  const accent = dark ? firstHex(f.accentDark, settings.accentDark, "#3ccba8") : firstHex(f.accentLight, settings.accentLight, "#0e7c66");
  // Mirror the public page: disabled links never render.
  const visible = links.filter((l) => l.enabled);
  const cards = visible.filter((l) => l.display !== "icon");
  const socials = visible.filter((l) => l.display === "icon").slice(0, 5);
  const shape = SHAPE[f.profileShape ?? settings.profileShape] ?? "rounded-full";
  const layout = device === "desktop" ? (f.layout ?? settings.layout) : (f.layoutMobile ?? settings.layoutMobile);
  const editorial = layout === "editorial";
  const bs = f.buttonStyle ?? settings.buttonStyle;
  const br = f.buttonRadius ?? settings.buttonRadius;
  const radiusPx = br === "pill" ? 9999 : br === "sharp" ? 8 : 16;
  const bbg = f.buttonBg ?? settings.buttonBg ?? "";
  const fbg = f.featuredBg ?? settings.featuredBg ?? "";
  const bbd = f.buttonBorder ?? settings.buttonBorder;
  const bsh = f.buttonShadow ?? settings.buttonShadow;
  const bhv = f.buttonHover ?? settings.buttonHover;
  const bhc = f.buttonHoverColor ?? settings.buttonHoverColor ?? "";
  const hoverVars = /^#[0-9a-fA-F]{6}$/.test(bhc) ? { ["--btn-hover-bg" as string]: bhc, ["--btn-hover-border" as string]: bhc } : {};
  const cardStyle = (featured: boolean) => {
    const s: Record<string, string | number> = { borderRadius: radiusPx };
    if (featured) {
      if (/^#[0-9a-fA-F]{6}$/.test(fbg)) s.background = fbg;
    } else {
      if (bs === "glass") { s.background = "color-mix(in srgb, var(--card) 50%, transparent)"; s.backdropFilter = "blur(10px)"; s.WebkitBackdropFilter = "blur(10px)"; }
      else if (bs === "outline") { s.background = "transparent"; }
      else if (/^#[0-9a-fA-F]{6}$/.test(bbg)) { s.background = bbg; }
      if (bbd === "none") s.borderWidth = 0;
    }
    if (bbd === "thick") s.borderWidth = 2.5;
    if (bsh === "soft") s.boxShadow = "0 2px 10px rgba(0,0,0,.09)";
    else if (bsh === "hard") s.boxShadow = "4px 4px 0 var(--ink)";
    return s;
  };

  const bannerUrl = f.bannerUrl ?? settings.bannerUrl;
  const bannerVideo = settings.bannerVideoUrl;
  const bannerPH = ({ sm: "h-12", md: "h-20", lg: "h-28", xl: "h-36" } as Record<string, string>)[f.bannerHeight ?? settings.bannerHeight] ?? "h-20";
  const headingStyle = { fontFamily: "var(--font-heading)" } as const;
  const photoBig = settings.avatarUrl
    ? <img src={settings.avatarUrl} alt="" className="w-full aspect-[4/5] object-cover rounded-2xl bg-tile" />
    : <div className="w-full aspect-[4/5] rounded-2xl bg-tile flex items-center justify-center"><span className="text-[11px] font-semibold uppercase tracking-wide text-muted">{t("Your photo")}</span></div>;
  const photoBleed = bannerVideo
    ? <video src={bannerVideo} autoPlay muted loop playsInline className="block w-full aspect-[3/4] object-cover bg-tile" />
    : settings.avatarUrl
    ? <img src={settings.avatarUrl} alt="" className="block w-full aspect-[3/4] object-cover bg-tile" />
    : <div className="w-full aspect-[3/4] bg-tile flex items-center justify-center"><span className="text-[11px] font-semibold uppercase tracking-wide text-muted">{t("Your photo")}</span></div>;
  const fadeEl = <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5" style={{ background: "linear-gradient(to top, var(--bg), transparent)" }} />;
  const avatarSm = (extra = "") => settings.avatarUrl
    ? <img src={settings.avatarUrl} alt="" className={`w-20 h-20 object-cover ${shape} ${extra}`} />
    : <div className={`w-20 h-20 bg-accent text-[var(--on-accent,#fff)] flex items-center justify-center text-2xl font-bold ${shape} ${extra}`}>{name.trim()[0]?.toUpperCase() ?? "•"}</div>;
  const texts = <>{bio ? <p className="text-xs text-muted leading-snug max-w-[240px]">{bio}</p> : null}{tagline ? <p className="text-[13px] font-medium max-w-[240px]">{tagline}</p> : null}</>;
  const fontHref = googleFontsHref(googleFamilies(f.fontBody ?? settings.fontBody, f.fontHeading ?? settings.fontHeading));

  return (
    <div className={`flex flex-col items-center gap-3 ${full ? "h-full min-h-0 w-full" : ""}`}>
      {fontHref ? <link rel="stylesheet" href={fontHref} precedence="default" /> : null}
      <div className="flex items-center gap-2 text-xs">
        <span className="font-semibold text-muted uppercase tracking-wider">{t("Live preview")}</span>
        {full ? null : <div className="flex bg-bg border border-line rounded-full p-0.5">
          <button type="button" onClick={() => setDevice("mobile")} aria-pressed={device === "mobile"} className={`h-6 px-2.5 rounded-full text-[11px] font-semibold cursor-pointer ${device === "mobile" ? "bg-accent/10 text-accent" : "text-muted"}`}>{t("Mobile")}</button>
          <button type="button" onClick={() => setDevice("desktop")} aria-pressed={device === "desktop"} className={`h-6 px-2.5 rounded-full text-[11px] font-semibold cursor-pointer ${device === "desktop" ? "bg-accent/10 text-accent" : "text-muted"}`}>{t("Desktop")}</button>
        </div>}
        <button type="button" onClick={() => setDark((d) => !d)} className={`${full ? "h-11 px-4" : "h-7 px-2.5"} rounded-full border border-line text-[12px] font-semibold cursor-pointer`}>{dark ? t("Dark") : t("Light")}</button>
        {profileUrl ? (
          <a href={profileUrl} target="_blank" rel="noopener noreferrer" title={t("Open live profile")} aria-label={t("Open live profile")} className={`grid ${full ? "h-11 w-11" : "h-7 w-7"} place-items-center rounded-full border border-line text-muted hover:text-ink`}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></svg>
          </a>
        ) : null}
      </div>
      <div className={full ? "relative w-full max-w-[480px] min-h-0 flex-1 overflow-hidden" : "relative rounded-[2.2rem] border-[6px] border-ink/80 bg-black overflow-hidden shadow-xl"} style={full ? undefined : { width: device === "desktop" ? 460 : 300, height: 600 }}>
        <div
          className="relative w-full h-full overflow-y-auto"
          data-btn={f.buttonStyle ?? settings.buttonStyle}
          data-btnr={f.buttonRadius ?? settings.buttonRadius}
          data-btnbd={bbd}
          data-btnsh={bsh}
          data-btnhv={bhv}
          style={{
            ...(full ? { zoom: 1.25 } : {}), // the body below is drawn at 0.8
            ...(dark ? DARK : LIGHT),
            ...hoverVars,
            ...(HEX.test(bbg) ? { ["--btn-bg" as string]: bbg } : {}),
            ...(HEX.test(fbg) ? { ["--feat-bg" as string]: fbg } : {}),
            ["--accent" as string]: accent,
            ["--on-accent" as string]: textOn(accent),
            ["--accent-soft" as string]: `color-mix(in srgb, ${accent} ${dark ? 22 : 14}%, ${dark ? "#1c1c20" : "#ffffff"})`,
            ["--font-body" as string]: fontStack(f.fontBody ?? settings.fontBody),
            ["--font-heading" as string]: fontStack(f.fontHeading ?? settings.fontHeading),
            fontFamily: "var(--font-body)",
            background: "var(--bg)",
            color: "var(--ink)",
          }}
        >
          <div className="sticky top-0 h-0"><div className="absolute inset-x-0 top-0 h-[588px]"><Background variant={f.background ?? settings.background} wallpaper={f.wallpaper ?? settings.wallpaper} imageUrl={settings.wallpaperImageUrl} imageDesktopUrl={settings.wallpaperImageDesktopUrl} dim={settings.wallpaperDim} blur={settings.wallpaperBlur} frame={device} /></div></div>
          <div className={`relative z-10 flex flex-col gap-3 px-4 pt-6 pb-8 ${editorial ? "text-left" : "items-center text-center"}`}>
            {layout === "banner" ? (
              <>
                {bannerVideo
                  ? <video src={bannerVideo} autoPlay muted loop playsInline className={`relative -mx-4 -mt-6 w-[calc(100%+2rem)] ${bannerPH} object-cover bg-accent`} />
                  : <div className={`relative -mx-4 -mt-6 w-[calc(100%+2rem)] ${bannerPH} bg-accent`} style={bannerUrl ? { backgroundImage: `url(${bannerUrl})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined} />}
                {avatarSm("-mt-8 border-4 relative z-10")}
                <h1 className="text-lg font-bold leading-tight" style={headingStyle}>{name}</h1>
                {texts}
              </>
            ) : layout === "callout" ? (
              <>
                <h1 className="relative z-10 text-[34px] font-extrabold tracking-tight leading-[0.9] px-1" style={headingStyle}>{name}</h1>
                <div className="relative -mx-4 -mt-6">
                  {photoBleed}
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-1/4" style={{ background: "linear-gradient(to bottom, var(--bg), transparent)" }} />
                  {fadeEl}
                </div>
                {texts}
              </>
            ) : layout === "hero" ? (
              <>
                <div className="relative -mx-4 -mt-6">
                  {photoBleed}
                  {fadeEl}
                  <h1 className="absolute inset-x-0 bottom-2 px-3 text-center text-2xl font-extrabold leading-none" style={headingStyle}>{name}</h1>
                </div>
                {texts}
              </>
            ) : editorial ? (
              <div className="grid grid-cols-[1.1fr_1fr] gap-3 items-center w-full text-left">
                <div className="flex flex-col gap-1.5">
                  {bio ? <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">{bio}</p> : null}
                  <h1 className="text-lg font-extrabold leading-[1.1]" style={headingStyle}>{tagline || name}</h1>
                </div>
                <div className="w-full">{photoBig}</div>
              </div>
            ) : (
              <>
                {avatarSm()}
                <h1 className="text-lg font-bold leading-tight" style={headingStyle}>{name}</h1>
                {texts}
              </>
            )}
            {socials.length ? (
              <div className="flex gap-2 pt-0.5">
                {socials.map((s) => (
                  <span key={s.id} className="w-8 h-8 rounded-full bg-card border border-line flex items-center justify-center overflow-hidden"><LinkIcon title={s.title} iconUrl={s.iconUrl} iconEmoji={s.iconEmoji} url={s.url} size={32} round /></span>
                ))}
              </div>
            ) : null}
            {body ? (
              <div className="w-full pt-2 text-left">
                <style dangerouslySetInnerHTML={{ __html: OWN_BG_CSS + surfaceCss(bbg, [["", accent]]) }} />
                <div className="flex flex-col gap-5" style={{ zoom: device === "desktop" ? 0.7 : 0.8 }} onClickCapture={(e) => { e.preventDefault(); e.stopPropagation(); }}>{body}</div>
              </div>
            ) : (
            <div className="w-full flex flex-col gap-2.5 pt-2">
              {body === undefined && cards.map((l) => <PreviewLinkCard key={l.id} link={l} baseStyle={cardStyle(l.display === "featured")} />)}
              {body === null || cards.length === 0 ? <div style={cardStyle(false)} className="border border-line bg-card px-3 py-3 text-xs text-muted">{t("Your links appear here")}</div> : null}
            </div>
            )}
            {extras ? <div className="w-full pt-1">{extras}</div> : null}
            <PreviewFeeds feeds={feeds} posts={posts} />
            {floatExtras ? (
              <div className="sticky bottom-3 z-20 w-full flex justify-end pointer-events-none pt-2">
                <div className="pointer-events-auto">{floatExtras}</div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Scaled-down mirror of the public <Card>: per-link colours, icon, animation and
 *  the badge in its chosen corner + direction. */
function PreviewLinkCard({ link, baseStyle }: { link: Link; baseStyle: CSSProperties }) {
  const st = (link.style ?? {}) as { bg?: string; textColor?: string; radius?: number; border?: string; animation?: string; badge?: string; badgeTone?: string; badgePos?: string; badgeStyle?: string; icon?: string };
  const featured = link.display === "featured";
  const anim = ["shine", "glow", "shake", "pulse", "bounce"].includes(st.animation ?? "") ? `lk-anim lk-${st.animation}` : "";
  const badge = typeof st.badge === "string" ? st.badge.trim().slice(0, 10) : "";
  const pos = (["tl", "tr", "bl", "br"].includes(st.badgePos ?? "") ? st.badgePos : "tl") as "tl" | "tr" | "bl" | "br";
  const kind = st.badgeStyle === "ribbon" || st.badgeStyle === "inline" ? st.badgeStyle : "pill";
  const colors = badgeToneStyle(st.badgeTone);
  const pillCorner = { tl: "top-1 left-1.5", tr: "top-1 right-1.5", bl: "bottom-1 left-1.5", br: "bottom-1 right-1.5" }[pos];
  const ribbonCorner = {
    tl: "top-[7px] -left-[26px] -rotate-45",
    tr: "top-[7px] -right-[26px] rotate-45",
    bl: "bottom-[7px] -left-[26px] rotate-45",
    br: "bottom-[7px] -right-[26px] -rotate-45",
  }[pos];
  const reserve = badge && kind === "pill" ? (pos[0] === "t" ? "pt-5 pb-2" : "pt-2 pb-5") : "py-2";
  const style: CSSProperties = {
    ...baseStyle,
    ...(st.bg ? { background: st.bg } : {}),
    ...(st.textColor ? { color: st.textColor } : {}),
    ...(st.radius != null ? { borderRadius: st.radius } : {}),
    ...(st.border ? { borderColor: st.border } : {}),
  };
  return (
    <div style={style} className={`pv-card relative flex items-center gap-2.5 overflow-hidden border text-left ${badge && kind === "ribbon" && pos[1] === "r" ? "pr-8" : "pr-2.5"} ${badge && kind === "ribbon" && pos[1] === "l" ? "pl-8" : "pl-2.5"} ${reserve} ${anim} ${featured ? "bg-accent-soft border-accent" : "bg-card border-line"}`}>
      {badge && kind === "pill" ? <span className={`pointer-events-none absolute z-10 rounded-full px-1.5 py-0.5 text-[8px] font-bold uppercase leading-none shadow-sm ${pillCorner}`} style={colors}>{badge}</span> : null}
      {badge && kind === "ribbon" ? <span className={`pointer-events-none absolute z-10 w-[86px] py-0.5 text-center text-[7px] font-bold uppercase leading-none shadow ${ribbonCorner}`} style={colors}>{badge}</span> : null}
      {st.icon === "none" ? null : <LinkIcon title={link.title} iconUrl={link.iconUrl} iconEmoji={link.iconEmoji} url={link.url} size={30} />}
      <span className="flex min-w-0 flex-col">
        {badge && kind === "inline" ? <span className="mb-0.5 inline-flex w-fit rounded-full px-1.5 py-0.5 text-[8px] font-bold uppercase leading-none shadow-sm" style={colors}>{badge}</span> : null}
        <span className="truncate text-[13px] font-semibold">{link.title}</span>
        {link.subtitle ? <span className={`truncate text-[11px] ${st.textColor ? "opacity-75" : "text-muted"}`}>{link.subtitle}</span> : null}
      </span>
    </div>
  );
}

/** Compact, scaled render of the enabled feeds for the device preview. Approximates
 *  the four public feed styles (list / grid / carousel / showcase). Embeds are shown
 *  as image cards here — the real page plays them. */
function PreviewFeeds({ feeds, posts }: { feeds: Feed[]; posts: Post[] }) {
  const active = feeds.filter((f) => f.enabled);
  if (!active.length) return null;
  return (
    <>
      {active.map((f) => {
        const items = posts.filter((p) => p.feedId === f.id && p.enabled);
        if (!items.length) return null;
        return (
          <div key={f.id} className="w-full flex flex-col gap-2 pt-2 text-left">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-muted px-0.5">{f.title}</div>
            {f.style === "grid" ? (
              <div className="grid grid-cols-3 gap-1">
                {items.map((p) => (
                  <div key={p.id} className="aspect-square rounded-lg bg-tile overflow-hidden">
                    {p.imageUrl ? <img src={p.imageUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : null}
                  </div>
                ))}
              </div>
            ) : f.style === "carousel" ? (
              <div className="flex gap-2 overflow-x-auto snap-x snap-mandatory -mx-1 px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {items.map((p) => <div key={p.id} className="snap-start"><PreviewPostCard post={p} wide /></div>)}
              </div>
            ) : f.style === "showcase" ? (
              <div className="flex flex-col gap-2">
                <PreviewBigCard post={items[0]} />
                {items.slice(1).map((p) => <PreviewPostCard key={p.id} post={p} />)}
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {items.map((p) => <PreviewPostCard key={p.id} post={p} />)}
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}

function PreviewPostCard({ post, wide }: { post: Post; wide?: boolean }) {
  const date = post.publishedAt ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(post.publishedAt)) : null;
  return (
    <div className={`flex gap-2 rounded-xl border border-line bg-card p-2 ${wide ? "w-[130px] shrink-0 flex-col" : ""}`}>
      <div className={`${wide ? "w-full h-16" : "w-10 h-10"} rounded-lg bg-tile overflow-hidden shrink-0`}>
        {post.imageUrl ? <img src={post.imageUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : null}
      </div>
      <div className="flex flex-col min-w-0">
        <span className="text-[11px] leading-tight line-clamp-2">{post.title || post.excerpt || hostOf(post.url)}</span>
        <span className="text-[10px] text-muted truncate">{hostOf(post.url)}{date ? ` · ${date}` : ""}</span>
      </div>
    </div>
  );
}

function PreviewBigCard({ post }: { post: Post }) {
  return (
    <div className="rounded-xl border border-line bg-card overflow-hidden">
      <div className="aspect-[16/10] bg-tile overflow-hidden">{post.imageUrl ? <img src={post.imageUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : null}</div>
      <div className="px-2.5 py-2 text-[11px] font-semibold line-clamp-1">{post.title || post.excerpt || hostOf(post.url)}</div>
    </div>
  );
}
