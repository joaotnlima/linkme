"use client";

/* eslint-disable @next/next/no-img-element */
import { useState, type ChangeEvent } from "react";
import { setWallpaperImage } from "@/lib/actions";
import { compressImage, MAX_UPLOAD_BYTES } from "@/lib/image-compress";
import { useTexts } from "@/components/Texts";
import { ActionForm, Status, inputCls } from "./ui";

/** The background picker opens this input from its "Your image or GIF" tile. */
export const WALLPAPER_INPUT_ID = "wallpaper-upload";
export const WALLPAPER_PANEL_ID = "wallpaper-panel";

const SLOTS = [
  { key: "phone", label: "Phone", file: "wallpaper", url: "url", clear: "clear", w: 1080, h: 1920, shape: "h-40 aspect-[9/16]" },
  { key: "desktop", label: "Computer", file: "wallpaperDesktop", url: "urlDesktop", clear: "clearDesktop", w: 1920, h: 1080, shape: "h-40 max-w-full aspect-video" },
] as const;

const btn = "h-11 sm:h-9 px-3 rounded-xl border border-line text-[13px] font-semibold inline-flex items-center cursor-pointer";

/**
 * The owner's image or GIF as page background ("wallpaper = image"). Its own form,
 * separate from the Look settings form. Photos are resized in the browser before
 * upload; GIFs are sent as they are, to keep them moving.
 */
export function WallpaperImage({ url, desktopUrl, dim, blur, active, dark }: { url: string | null; desktopUrl?: string | null; dim?: number | null; blur?: boolean | null; active?: boolean; dark?: boolean }) {
  const t = useTexts();
  const [d, setD] = useState<number>(dim ?? 40);
  const [b, setB] = useState<boolean>(!!blur);
  const [problem, setProblem] = useState<string | null>(null);
  const [sizes, setSizes] = useState<Record<string, [number, number]>>({});
  const saved = { phone: url, desktop: desktopUrl ?? null };
  const any = !!(url || desktopUrl);
  // The page's own colours, not the admin's: the fade goes toward the page.
  const page = dark ? { bg: "#121214", ink: "#eceae4" } : { bg: "#f4f3ef", ink: "#16161a" };

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const original = input.files?.[0];
    if (!original) return;
    setProblem(null);
    const file = await compressImage(original);
    if (file.size > MAX_UPLOAD_BYTES) {
      input.value = "";
      setProblem(t("That file is {n} MB. Keep it under 4 MB.", { n: (file.size / 1024 / 1024).toFixed(1) }));
      return;
    }
    if (file !== original) {
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
    }
    input.form?.requestSubmit();
  }

  return (
    <ActionForm action={setWallpaperImage} className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-4">
      {(state, pending) => (
        <>
          <div id={WALLPAPER_PANEL_ID} className="scroll-mt-4">
            <span className="text-sm font-semibold text-ink">{t("Background image or GIF")}</span>
            <p className="text-xs text-muted mt-0.5">{t("Fills the screen behind your page and stays in place while people scroll.")}</p>
          </div>
          <div className="flex flex-wrap gap-4">
            {SLOTS.map((s) => {
              const own = saved[s.key];
              const shown = own ?? url ?? desktopUrl ?? null;
              const size = own ? sizes[own] : undefined;
              const small = size && (size[0] < s.w * 0.6 || size[1] < s.h * 0.6);
              return (
                <div key={s.key} className="flex flex-col gap-2 min-w-0">
                  <span className="text-[13px] font-semibold text-ink">
                    {t(s.label)} <span className="font-normal text-muted tabular-nums">{s.w} × {s.h} px</span>
                  </span>
                  <div className={`relative overflow-hidden rounded-xl self-start border border-line bg-tile ${s.shape}`}>
                    {shown ? (
                      <>
                        <img
                          key={shown}
                          src={shown}
                          alt=""
                          ref={(el) => {
                            if (el?.complete && el.naturalWidth && !sizes[shown]) setSizes((v) => ({ ...v, [shown]: [el.naturalWidth, el.naturalHeight] }));
                          }}
                          onLoad={(e) => { const { naturalWidth: w, naturalHeight: h } = e.currentTarget; setSizes((v) => ({ ...v, [shown]: [w, h] })); }}
                          className="absolute inset-0 h-full w-full object-cover"
                          style={b ? { filter: "blur(4px)", transform: "scale(1.06)" } : undefined}
                        />
                        <div className="absolute inset-0" style={{ background: page.bg, opacity: d / 100 }} />
                        <span className="absolute inset-x-0 top-1/3 text-center text-xs font-bold" style={{ color: page.ink }}>{t("Your name")}</span>
                      </>
                    ) : null}
                    {!own ? (
                      <span className={`absolute inset-x-1 bottom-1.5 text-center text-[11px] font-medium leading-tight ${shown ? "" : "text-muted"}`} style={shown ? { color: page.ink } : undefined}>
                        {shown ? (s.key === "phone" ? t("Using the computer image") : t("Using the phone image")) : s.key === "phone" ? t("Tall image") : t("Optional, wide image")}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <label className={`${btn} has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent ${pending ? "opacity-60" : ""}`}>
                      {own ? t("Replace") : t("Upload")}
                      <input id={s.key === "phone" ? WALLPAPER_INPUT_ID : undefined} type="file" name={s.file} disabled={pending} accept="image/png,image/jpeg,image/webp,image/gif" aria-label={s.key === "phone" ? t("Background for phones") : t("Background for computers")} className="sr-only" onChange={pick} />
                    </label>
                    {own ? <button type="submit" name={s.clear} value="1" disabled={pending} className={btn}>{t("Remove")}</button> : null}
                  </div>
                  {small ? <span className="max-w-[180px] text-xs text-[#B45309]">{t("This one is {w} × {h} px and may look blurry.", { w: size[0], h: size[1] })}</span> : null}
                </div>
              );
            })}
          </div>

          <input type="hidden" name="wallpaperDim" value={d} />
          {b ? <input type="hidden" name="wallpaperBlur" value="1" /> : null}
          {any ? (
            <div className="flex flex-col gap-2.5 rounded-xl border border-line bg-bg/40 p-3">
              <label className="flex items-center gap-2 text-xs text-muted">
                <span className="whitespace-nowrap">{t("Fade for legibility")}</span>
                <input type="range" min="0" max="80" value={d} onChange={(e) => setD(Number(e.target.value))} className="flex-1 min-w-0 accent-accent" />
                <span className="w-8 text-right tabular-nums">{d}%</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-muted">
                <input type="checkbox" checked={b} onChange={(e) => setB(e.target.checked)} /> {t("Blur the image")}
              </label>
            </div>
          ) : null}

          <details>
            <summary className="cursor-pointer text-[13px] font-medium text-muted">{t("Use a link instead")}</summary>
            <div className="mt-2 flex flex-col gap-2">
              {SLOTS.map((s) => (
                <input key={`${s.key}-${saved[s.key] ?? ""}`} name={s.url} type="text" inputMode="url" defaultValue={saved[s.key] ?? ""} aria-label={s.key === "phone" ? t("Phone image link") : t("Computer image link")} placeholder={`${s.key === "phone" ? t("Phone image link") : t("Computer image link")}, https://…`} className={inputCls} />
              ))}
            </div>
          </details>

          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" disabled={pending} className="h-11 sm:h-9 px-3 rounded-xl bg-accent text-[var(--on-accent,#fff)] text-[13px] font-semibold disabled:opacity-60 cursor-pointer">{pending ? t("Saving…") : any && !active ? t("Use this background") : t("Apply")}</button>
            {problem ? <span role="alert" className="text-sm text-[#B45309]">{problem}</span> : <Status state={state} />}
          </div>
          <p className="text-xs text-muted">{t("One image is enough: it is cropped to fill every screen. Large photos are resized for you. GIFs can be up to 4 MB, and visitors who turn off motion see your page colour instead.")}</p>
        </>
      )}
    </ActionForm>
  );
}
