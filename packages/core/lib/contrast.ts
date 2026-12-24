// Text that stays readable on the colours an owner picks.

const [WHITE, INK] = ["#ffffff", "#16161a"];

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}
/** White or near-black, whichever reads better on this `#rrggbb`. */
export const textOn = (hex: string) => (contrast(hex, WHITE) >= contrast(hex, INK) ? WHITE : INK);

/**
 * When buttons and cards have a colour of the owner's (solid style), their text follows that
 * colour instead of the theme: near-black on a light one at night too. `themes` pairs what comes
 * before the selector with that theme's accent, which is replaced where it can't be read.
 */
export function surfaceCss(buttonBg: string | null | undefined, themes: [prefix: string, accent: string][]): string {
  if (!/^#[0-9a-f]{6}$/i.test(buttonBg ?? "")) return "";
  const bg = buttonBg as string, ink = textOn(bg);
  const sel = '[data-btn="solid"] .cz-surface:not(.cz-featured):not(.cz-own-bg)';
  const mix = (n: number) => `color-mix(in srgb,${ink} ${n}%,${bg})`;
  return (
    `${sel}{--ink:${ink};--muted:${mix(72)};--tile:${mix(10)};--line:${mix(22)};--card:${bg};color:${ink}}` +
    themes.map(([prefix, accent]) => (contrast(accent, bg) < 3 ? `${prefix} ${sel}{--accent:${ink};--on-accent:${bg}}` : "")).join("")
  );
}
