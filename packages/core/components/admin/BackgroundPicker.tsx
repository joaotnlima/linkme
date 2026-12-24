"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { useTexts } from "@/components/Texts";
import { WALLPAPER_INPUT_ID, WALLPAPER_PANEL_ID } from "./WallpaperImage";
import { BACKGROUNDS, DEFAULT_BACKGROUND, type BackgroundKey } from "@/components/public/backgrounds";

// Live, theme-aware background picker. Each tile renders the real background so
// what you pick is what the homepage shows. Writes the choice to a hidden input
// that submits with the Look form (name="background").
export function BackgroundPicker({ value, wallpaper, imageUrl }: { value?: string | null; wallpaper?: string | null; imageUrl?: string | null }) {
  const t = useTexts();
  const initial = (BACKGROUNDS.some((b) => b.key === value) ? value : DEFAULT_BACKGROUND) as BackgroundKey;
  const [selected, setSelected] = useState<BackgroundKey>(initial);
  // Mirror the saved wallpaper mode; picking a pattern switches back to the animated
  // scene (so it wins over any image set in the separate image-background form).
  const [mode, setMode] = useState<string>(wallpaper ?? "animated");
  const ref = useRef<HTMLInputElement>(null);
  const modeRef = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.dispatchEvent(new Event("input", { bubbles: true })); }, [selected]);
  useEffect(() => { modeRef.current?.dispatchEvent(new Event("input", { bubbles: true })); }, [mode]);
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold text-ink">{t("Background")}</span>
      <input ref={ref} type="hidden" name="background" value={selected} />
      <input ref={modeRef} type="hidden" name="wallpaper" value={mode} />
      {mode === "image" ? (
        <span className="text-xs text-muted">{t("Your image is on. Pick a pattern to switch back.")} <a href={`#${WALLPAPER_PANEL_ID}`} className="font-semibold text-accent">{t("Change image")}</a></span>
      ) : null}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => (imageUrl ? setMode("image") : document.getElementById(WALLPAPER_INPUT_ID)?.click())}
          aria-pressed={mode === "image"}
          className={`relative h-20 rounded-xl overflow-hidden bg-bg border text-left transition cursor-pointer ${mode === "image" ? "border-accent ring-2 ring-accent" : imageUrl ? "border-line hover:border-muted" : "border-dashed border-muted hover:border-ink"}`}
        >
          {imageUrl ? <img src={imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <span aria-hidden="true" className="absolute inset-x-0 top-3 text-center text-2xl leading-none text-muted">+</span>}
          <span className="absolute bottom-1 left-1.5 z-10 text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-card/80 text-ink backdrop-blur-sm">{t("Your image or GIF")}</span>
          {mode === "image" ? <span className="absolute top-1 right-1 z-10 w-4 h-4 rounded-full bg-accent text-[var(--on-accent,#fff)] text-[10px] font-bold flex items-center justify-center">✓</span> : null}
        </button>
        {BACKGROUNDS.map(({ key, label, Component }) => {
          const on = key === selected && mode !== "image";
          return (
            <button
              key={key}
              type="button"
              onClick={() => { setSelected(key); setMode("animated"); }}
              aria-pressed={on}
              className={`relative h-20 rounded-xl overflow-hidden bg-bg border text-left transition cursor-pointer ${on ? "border-accent ring-2 ring-accent" : "border-line hover:border-muted"}`}
            >
              <Component />
              <span className="absolute bottom-1 left-1.5 z-10 text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-card/80 text-ink backdrop-blur-sm">{t(label)}</span>
              {on ? <span className="absolute top-1 right-1 z-10 w-4 h-4 rounded-full bg-accent text-[var(--on-accent,#fff)] text-[10px] font-bold flex items-center justify-center">✓</span> : null}
            </button>
          );
        })}
      </div>
      <span className="text-xs text-muted">{t("Pick a motion background. All adapt to light & dark; motion is disabled for visitors who prefer reduced motion.")}</span>
    </div>
  );
}
