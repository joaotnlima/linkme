import { renderBackground } from "./backgrounds";

// Decorative homepage background, selected in the backoffice (Look → Background).
// Either an animated scene (pure CSS/SVG, theme-aware, respects reduced motion — see
// ./backgrounds.tsx) or the owner's own image with a legibility scrim + optional blur.
export function Background({
  variant,
  wallpaper,
  imageUrl,
  dim = 40,
  blur = false,
}: {
  variant?: string | null;
  wallpaper?: string | null;
  imageUrl?: string | null;
  dim?: number | null;
  blur?: boolean | null;
}) {
  if (wallpaper === "image" && imageUrl) {
    const scrim = Math.min(80, Math.max(0, dim ?? 40)) / 100;
    return (
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${imageUrl})`, ...(blur ? { filter: "blur(8px)", transform: "scale(1.06)" } : {}) }}
        />
        {scrim > 0 ? <div className="absolute inset-0" style={{ background: `rgba(0,0,0,${scrim})` }} /> : null}
      </div>
    );
  }
  return renderBackground(variant);
}
