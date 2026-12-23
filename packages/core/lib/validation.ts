import { BADGE_HEX, BADGE_TONE_NAMES } from "@/lib/badge";
import { z } from "zod";
import { BACKGROUND_KEYS } from "@/components/public/backgrounds";
const fontName = z.string().trim().max(50).regex(/^[A-Za-z0-9 ]*$/, "Letters, numbers and spaces only").default("");
const hexColor = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #0e7c66");
const optUrl = z.string().trim().max(600).optional().or(z.literal(""));

/** http(s) URLs, plus mailto: and tel: (safe, non-script schemes). Bare hosts get https://. */
export const httpUrl = z
  .string()
  .trim()
  .transform((s) => (/^(https?:\/\/|mailto:|tel:)/i.test(s) ? s : `https://${s}`))
  .refine((s) => /^(https?:\/\/[^\s]+|mailto:[^\s@]+@[^\s@]+|tel:\+?[0-9().\-\s]{3,})$/i.test(s), "Enter a valid URL, mailto: or tel:");

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "letters, digits and single dashes")
  .max(64);

export const linkInput = z.object({
  url: httpUrl,
  title: z.string().trim().min(1).max(120),
  subtitle: z.string().trim().max(160).optional().or(z.literal("")),
  section: z.string().trim().max(60).optional().or(z.literal("")),
  display: z.enum(["card", "featured", "icon"]).default("card"),
  enabled: z.boolean().default(true),
  slug: slugSchema.optional().or(z.literal("")),
  iconEmoji: z.string().trim().max(8).optional().or(z.literal("")),
  // An explicit favicon/icon image URL (overrides the auto-fetched brand icon).
  iconUrl: optUrl,
  // Per-link image + visual overrides. `style` keys are CSS values; omit a key to
  // inherit the page's global look. `imageMode` decides how `imageUrl` is used.
  imageUrl: optUrl,
  imageMode: z.enum(["icon", "thumbnail", "background"]).default("icon"),
  style: z
    .object({
      bg: z.string().trim().max(32).optional(),
      textColor: z.string().trim().max(32).optional(),
      radius: z.number().int().min(0).max(40).optional(),
      border: z.string().trim().max(32).optional(),
      // Looping attention animation for the button (empty = none).
      animation: z.enum(["shine", "glow", "shake", "pulse", "bounce"]).optional(),
      // Highlight badge: short label + colour (named tone or #rrggbb), with a corner and a direction
      // (pill = corner chip, ribbon = angled corner banner, inline = chip in flow).
      badge: z.string().trim().max(10).optional(),
      badgeTone: z.union([z.enum(BADGE_TONE_NAMES), z.string().regex(BADGE_HEX)]).optional(),
      badgePos: z.enum(["tl", "tr", "bl", "br"]).optional(),
      badgeStyle: z.enum(["pill", "ribbon", "inline"]).optional(),
      // "none" renders the link with no icon tile (text only).
      icon: z.enum(["none"]).optional(),
    })
    .partial()
    .optional(),
});
export type LinkInput = z.infer<typeof linkInput>;

export const settingsInput = z.object({
  displayName: z.string().trim().min(1).max(80),
  bio: z.string().trim().max(160),
  tagline: z.string().trim().max(200),
  quote: z.string().trim().max(200),
  siteTitle: z.string().trim().max(80),
  siteDescription: z.string().trim().max(200),
  themeDefault: z.enum(["auto", "light", "dark"]),
  footer: z.string().trim().max(80),
  layout: z.enum(["editorial", "classic", "hero", "banner", "callout"]).default("editorial"),
  layoutMobile: z.enum(["classic", "hero", "banner", "callout"]).default("classic"),
  background: z.enum(BACKGROUND_KEYS).default("paths"),
  accentLight: hexColor.default("#0e7c66"),
  accentDark: hexColor.default("#3ccba8"),
  buttonStyle: z.enum(["solid", "glass", "outline"]).default("solid"),
  buttonRadius: z.enum(["sharp", "rounded", "pill"]).default("rounded"),
  buttonBg: z.string().trim().regex(/^(#[0-9a-fA-F]{6})?$/, "Use a hex colour or leave empty").default(""),
  featuredBg: z.string().trim().regex(/^(#[0-9a-fA-F]{6})?$/, "Use a hex colour or leave empty").default(""),
  buttonBorder: z.enum(["none", "thin", "thick"]).default("thin"),
  buttonShadow: z.enum(["none", "soft", "hard"]).default("none"),
  buttonHover: z.enum(["none", "grow", "lift", "color"]).default("lift"),
  buttonHoverColor: z.string().trim().regex(/^(#[0-9a-fA-F]{6})?$/, "Use a hex colour or leave empty").default(""),
  wallpaper: z.enum(["animated", "solid", "gradient", "image", "video"]).default("animated"),
  wallpaperColor: optUrl,
  wallpaperColor2: optUrl,
  wallpaperImageUrl: optUrl,
  wallpaperImageDesktopUrl: optUrl,
  wallpaperVideoUrl: optUrl,
  profileShape: z.enum(["circle", "rounded", "squircle", "burst"]).default("circle"),
  bannerUrl: optUrl,
  bannerHeight: z.enum(["sm", "md", "lg", "xl"]).default("md"),
  logoUrl: optUrl,
  fontBody: fontName,
  fontHeading: fontName,
  ctaLabel: z.string().trim().max(40),
  leadLinkId: z.string().uuid().optional().or(z.literal("")),
});

export const feedInput = z.object({
  title: z.string().trim().min(1).max(60),
  source: z.enum(["manual", "instagram_graph"]),
  style: z.enum(["cards", "grid", "carousel", "showcase"]),
  enabled: z.boolean().default(true),
});

export const postInput = z.object({
  feedId: z.string().uuid(),
  url: httpUrl,
  title: z.string().trim().max(200).optional().or(z.literal("")),
});
