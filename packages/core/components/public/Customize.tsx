import type { CSSProperties } from "react";
import type { Settings } from "@/lib/db/schema";
import { surfaceCss } from "@/lib/contrast";
import { fontStack, googleFamilies, googleFontsHref } from "@/lib/font-options";

const hex = (v: string | null | undefined, fallback: string) => (/^#[0-9a-fA-F]{6}$/.test(v ?? "") ? (v as string) : fallback);

const SHAPE: Record<string, string> = { circle: "rounded-full", rounded: "rounded-2xl", squircle: "rounded-[32%]", burst: "cz-burst" };
export const shapeClass = (shape?: string | null) => SHAPE[shape ?? "circle"] ?? "rounded-full";

/**
 * Props to spread on the public page's root <main>: button style/roundness hooks
 * (consumed by the .cz-* rules in globals.css) and the chosen fonts as CSS vars.
 */
export function customMainProps(s: Settings) {
  return {
    "data-btn": s.buttonStyle,
    "data-btnr": s.buttonRadius,
    "data-btnbd": s.buttonBorder,
    "data-btnsh": s.buttonShadow,
    "data-btnhv": s.buttonHover,
    style: {
      ["--font-body" as string]: fontStack(s.fontBody),
      ["--font-heading" as string]: fontStack(s.fontHeading),
      ...(hex(s.buttonBg, "") ? { ["--btn-bg" as string]: s.buttonBg } : {}),
      ...(hex(s.featuredBg, "") ? { ["--feat-bg" as string]: s.featuredBg } : {}),
      ...(hex(s.buttonHoverColor, "") ? { ["--btn-hover-bg" as string]: s.buttonHoverColor, ["--btn-hover-border" as string]: s.buttonHoverColor } : {}),
      fontFamily: "var(--font-body)",
    } as CSSProperties,
  };
}

/** A link's own background beats the page-wide button style (repeated class = specificity). */
export const OWN_BG_CSS = ".cz-surface.cz-own-bg.cz-own-bg.cz-own-bg{background:var(--own-bg)!important}";

/** Per-theme accent override + the Google Fonts stylesheet for the chosen families. */
export function Customize({ settings }: { settings: Settings }) {
  const al = hex(settings.accentLight, "#0e7c66");
  const ad = hex(settings.accentDark, "#3ccba8");
  const css =
    `:root{--accent:${al};--accent-soft:color-mix(in srgb, ${al} 14%, #ffffff)}` +
    `html[data-theme="dark"]{--accent:${ad};--accent-soft:color-mix(in srgb, ${ad} 22%, #1c1c20)}` +
    OWN_BG_CSS +
    surfaceCss(settings.buttonBg, [[':root:not([data-theme="dark"])', al], ['html[data-theme="dark"]', ad]]) +
    // Per-link attention animations (link.style.animation). The card is already
    // position:relative + overflow-hidden, so the shine gloss clips to its shape.
    `.lk-shine::after{content:"";position:absolute;top:0;left:-60%;width:40%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.85),transparent);transform:skewX(-18deg);animation:lk-shine 3.2s ease-in-out infinite;pointer-events:none}` +
    `@keyframes lk-shine{0%,60%{left:-60%}100%{left:130%}}` +
    `.lk-glow{animation:lk-glow 2.2s ease-in-out infinite}` +
    `@keyframes lk-glow{0%,100%{box-shadow:0 0 0 0 color-mix(in srgb,var(--accent) 55%,transparent)}50%{box-shadow:0 0 18px 2px color-mix(in srgb,var(--accent) 55%,transparent)}}` +
    `.lk-shake{animation:lk-shake 3s ease-in-out infinite}` +
    `@keyframes lk-shake{0%,88%,100%{transform:translateX(0)}90%{transform:translateX(-3px)}92%{transform:translateX(3px)}94%{transform:translateX(-2px)}96%{transform:translateX(2px)}}` +
    `.lk-pulse{animation:lk-pulse 2.4s ease-in-out infinite}` +
    `@keyframes lk-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.025)}}` +
    `.lk-bounce{animation:lk-bounce 3s ease-in-out infinite}` +
    `@keyframes lk-bounce{0%,80%,100%{transform:translateY(0)}86%{transform:translateY(-6px)}92%{transform:translateY(-2px)}}` +
    `@media (prefers-reduced-motion:reduce){.lk-shine::after,.lk-glow,.lk-shake,.lk-pulse,.lk-bounce{animation:none!important}}`;
  const href = googleFontsHref(googleFamilies(settings.fontBody, settings.fontHeading));
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      {href ? <link rel="stylesheet" href={href} precedence="default" /> : null}
    </>
  );
}
