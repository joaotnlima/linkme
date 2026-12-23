// Client-side image downscaling + re-encoding. Runs in the browser (uses canvas),
// so it must only be imported from client components. Shrinking a photo before
// upload keeps every POST well under Vercel's ~4.5 MB request-body limit, so
// multi-photo uploads (large phone photos) stop failing silently after the first.

/** Vercel rejects request bodies over ~4.5 MB, so nothing bigger can reach an upload action. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

const MAX_EDGE = 2000; // longest side, px
const QUALITY = 0.85; // JPEG/WebP quality
// Only raster photos are compressed. GIF (animation) and PDF pass through untouched.
const COMPRESSIBLE = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

/** Does the browser encode WebP from a canvas? (Safari ≥14, all evergreens do.) */
function supportsWebp(): boolean {
  try {
    return document.createElement("canvas").toDataURL("image/webp").startsWith("data:image/webp");
  } catch {
    return false;
  }
}

function loadBitmap(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode failed"));
    };
    img.src = url;
  });
}

/**
 * Downscale `file` so its longest edge is ≤ MAX_EDGE and re-encode it (WebP when
 * supported, else JPEG). Returns a new File. On any failure — or for a type we don't
 * compress (GIF, PDF) — returns the ORIGINAL file unchanged, so callers can always
 * upload something. The upload route still enforces the real size/type limits.
 */
export async function compressImage(file: File): Promise<File> {
  if (!COMPRESSIBLE.has(file.type)) return file;
  try {
    const img = await loadBitmap(file);
    const scale = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, w, h);

    const type = supportsWebp() ? "image/webp" : "image/jpeg";
    const ext = type === "image/webp" ? "webp" : "jpg";
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, type, QUALITY));
    if (!blob) return file;

    // If re-encoding somehow produced a BIGGER file (tiny images), keep the original.
    if (blob.size >= file.size) return file;

    const base = (file.name.replace(/\.[^.]+$/, "") || "image").slice(0, 60);
    return new File([blob], `${base}.${ext}`, { type, lastModified: Date.now() });
  } catch {
    return file;
  }
}
