"use client";

import { useState } from "react";
import { setWallpaperImage } from "@/lib/actions";
import { ActionForm, Status, inputCls } from "./ui";

/**
 * Image background for the public page ("wallpaper = image"). Its own form (separate
 * from the Look settings form and from the pattern picker), mirroring BannerImage's
 * upload/URL plumbing. A legibility scrim (wallpaperDim) and optional blur keep text
 * readable over any photo. Setting an image switches the page off the motion pattern;
 * removing it falls back to the pattern.
 */
export function WallpaperImage({ url, dim, blur }: { url: string | null; dim?: number | null; blur?: boolean | null }) {
  const [d, setD] = useState<number>(dim ?? 40);
  const [b, setB] = useState<boolean>(!!blur);
  return (
    <ActionForm action={setWallpaperImage} className="flex flex-col gap-2.5 rounded-2xl border border-line bg-card p-4">
      {(state, pending) => (
        <>
          <span className="text-sm font-semibold text-ink">Image background <span className="font-normal text-muted">· overrides the pattern</span></span>
          {url ? (
            <div className="relative w-full h-28 rounded-xl overflow-hidden bg-tile">
              <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${url})`, ...(b ? { filter: "blur(6px)", transform: "scale(1.06)" } : {}) }} />
              <div className="absolute inset-0" style={{ background: `rgba(0,0,0,${Math.min(80, Math.max(0, d)) / 100})` }} />
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5">
                <div className="w-8 h-8 rounded-full bg-accent" />
                <span className="text-white text-xs font-bold" style={{ textShadow: "0 1px 4px rgba(0,0,0,.4)" }}>Your name</span>
              </div>
            </div>
          ) : null}
          <input name="url" type="url" defaultValue={url ?? ""} placeholder="Paste an image URL…" className={inputCls} />
          {/* dim + blur ride along on every submit */}
          <input type="hidden" name="wallpaperDim" value={d} />
          {b ? <input type="hidden" name="wallpaperBlur" value="1" /> : null}
          {url ? (
            <div className="flex flex-col gap-2 rounded-xl border border-line bg-bg/40 p-2.5">
              <label className="flex items-center gap-2 text-xs text-muted">
                <span className="whitespace-nowrap">Darken for legibility</span>
                <input type="range" min="0" max="80" value={d} onChange={(e) => setD(Number(e.target.value))} className="flex-1 accent-accent" />
                <span className="w-8 text-right tabular-nums">{d}%</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-muted">
                <input type="checkbox" checked={b} onChange={(e) => setB(e.target.checked)} /> Blur the image
              </label>
            </div>
          ) : null}
          <div className="flex gap-2 flex-wrap items-center">
            <button type="submit" disabled={pending} className="h-9 px-3 rounded-xl bg-ink text-bg text-[13px] font-semibold disabled:opacity-60 cursor-pointer">{pending ? "Saving…" : url ? "Apply" : "Use URL"}</button>
            <label className="h-9 px-3 rounded-xl border border-line text-[13px] font-semibold flex items-center cursor-pointer">
              Upload image
              <input type="file" name="wallpaper" accept="image/*" className="sr-only" onChange={(e) => e.currentTarget.form?.requestSubmit()} />
            </label>
            {url ? <button type="submit" name="clear" value="1" className="h-9 px-3 rounded-xl border border-line text-[13px] font-medium cursor-pointer">Remove</button> : null}
            <Status state={state} />
          </div>
          <p className="text-xs text-muted">PNG, JPEG, GIF or WebP, up to 8 MB. The scrim keeps your name &amp; buttons readable over the photo.</p>
        </>
      )}
    </ActionForm>
  );
}
