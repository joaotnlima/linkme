import type { CSSProperties } from "react";

/** Named badge tones. A tone may also be any #rrggbb colour. */
export const BADGE_TONE_NAMES = ["accent", "promo", "new", "neutral", "soft"] as const;
export type BadgeTone = (typeof BADGE_TONE_NAMES)[number] | `#${string}`;

export const BADGE_HEX = /^#[0-9a-fA-F]{6}$/;

const TONES: Record<string, CSSProperties> = {
  accent: { background: "var(--accent,#c85c3c)", color: "#fff" },
  promo: { background: "#d2452f", color: "#fff" },
  new: { background: "#1f9d57", color: "#fff" },
  neutral: { background: "rgba(20,16,12,.82)", color: "#fff" },
  soft: { background: "#fff", color: "#1b1714", boxShadow: "0 1px 3px rgba(0,0,0,.2)" },
};

/** A known tone name or a #rrggbb colour; anything else becomes "accent". */
export function cleanBadgeTone(raw: unknown): BadgeTone {
  if (typeof raw !== "string") return "accent";
  if (BADGE_HEX.test(raw)) return raw.toLowerCase() as BadgeTone;
  return (BADGE_TONE_NAMES as readonly string[]).includes(raw) ? (raw as BadgeTone) : "accent";
}

/** Perceived brightness decides whether the label is dark or white. */
export function readableText(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 160 ? "#1b1714" : "#fff";
}

/** Inline colours for a badge, shared by the public page and every preview. */
export function badgeToneStyle(raw: unknown): CSSProperties {
  const tone = cleanBadgeTone(raw);
  return tone[0] === "#" ? { background: tone, color: readableText(tone) } : TONES[tone];
}
