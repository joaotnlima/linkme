import { renderBackground } from "./backgrounds";

// Shown instead of a GIF to visitors who ask for less motion, so the page colour
// comes through.
const BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const isGif = (url: string) => /\.gif(\?|#|$)/i.test(url);
/** srcset splits on whitespace and commas. */
const srcset = (url: string) => url.replace(/\s/g, "%20").replace(/,/g, "%2C");
const WIDE = "(min-aspect-ratio: 1/1)";
const LESS_MOTION = "(prefers-reduced-motion: reduce)";

// Page background, selected in the backoffice (Look → Design). Either an animated
// scene (pure CSS/SVG, theme-aware, respects reduced motion, see ./backgrounds.tsx) or
// the owner's image or GIF. The image fills the screen and stays put while the page
// scrolls; stretching it over the whole page would crop a long page to a blurry sliver.
// Tall screens get `imageUrl`, wide ones `imageDesktopUrl`; either works alone.
// `frame` is for the admin preview: fill the parent and use that device's image.
export function Background({
  variant,
  wallpaper,
  imageUrl,
  imageDesktopUrl,
  dim = 40,
  blur = false,
  frame,
}: {
  variant?: string | null;
  wallpaper?: string | null;
  imageUrl?: string | null;
  imageDesktopUrl?: string | null;
  dim?: number | null;
  blur?: boolean | null;
  frame?: "mobile" | "desktop";
}) {
  const tall = imageUrl || imageDesktopUrl;
  const wide = imageDesktopUrl || imageUrl;
  if (wallpaper !== "image" || !tall || !wide) return renderBackground(variant);

  const fade = Math.min(80, Math.max(0, dim ?? 40)) / 100;
  return (
    <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
      <div className={`overflow-hidden ${frame ? "absolute inset-0" : "sticky top-0 h-lvh max-h-full"}`}>
        <picture>
          {frame || !isGif(wide) ? null : <source media={`${WIDE} and ${LESS_MOTION}`} srcSet={BLANK} />}
          {frame || wide === tall ? null : <source media={WIDE} srcSet={srcset(wide)} />}
          {frame || !isGif(tall) ? null : <source media={LESS_MOTION} srcSet={BLANK} />}
          <img
            src={frame === "desktop" ? wide : tall}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            style={blur ? { filter: "blur(8px)", transform: "scale(1.06)" } : undefined}
          />
        </picture>
        {/* Fades toward the page colour, so text keeps its contrast in light and dark. */}
        {fade > 0 ? <div className="absolute inset-0 bg-bg" style={{ opacity: fade }} /> : null}
      </div>
    </div>
  );
}
