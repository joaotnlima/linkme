"use client";

import { setBanner } from "@/lib/actions";
import { useTexts } from "@/components/Texts";
import { ActionForm, Status, inputCls } from "./ui";

// Banner media for the Banner header layout — image (URL/upload) or a looping video.
export function BannerImage({ url, videoUrl }: { url: string | null; videoUrl?: string | null }) {
  const t = useTexts();
  return (
    <ActionForm action={setBanner} className="flex flex-col gap-2.5 rounded-2xl border border-line bg-card p-4">
      {(state, pending) => (
        <>
          <span className="text-sm font-semibold text-ink">{t("Banner")} <span className="font-normal text-muted">· {t("for the Banner header")}</span></span>
          {videoUrl ? <video src={videoUrl} autoPlay muted loop playsInline className="w-full h-24 rounded-xl object-cover bg-tile" /> : url ? <div className="w-full h-24 rounded-xl bg-tile bg-cover bg-center" style={{ backgroundImage: `url(${url})` }} /> : null}
          <input name="url" type="url" defaultValue={videoUrl ?? url ?? ""} placeholder={t("Paste an image or video (.mp4/.webm/.mov) URL…")} className={inputCls} />
          <div className="flex gap-2 flex-wrap items-center">
            <button type="submit" disabled={pending} className="h-11 sm:h-9 px-3 rounded-xl bg-accent text-[var(--on-accent,#fff)] text-[13px] font-semibold disabled:opacity-60 cursor-pointer">{pending ? t("Saving…") : t("Use URL")}</button>
            <label className="h-11 sm:h-9 px-3 rounded-xl border border-line text-[13px] font-semibold flex items-center cursor-pointer">
              {t("Upload image")}
              <input type="file" name="banner" accept="image/*" className="sr-only" onChange={(e) => e.currentTarget.form?.requestSubmit()} />
            </label>
            <label className="h-11 sm:h-9 px-3 rounded-xl border border-line text-[13px] font-semibold flex items-center cursor-pointer">
              {t("Upload video")}
              <input type="file" name="bannerVideo" accept="video/mp4,video/webm,video/quicktime" className="sr-only" onChange={(e) => e.currentTarget.form?.requestSubmit()} />
            </label>
            {url ? <button type="submit" name="clear" value="1" className="h-11 sm:h-9 px-3 rounded-xl border border-line text-[13px] font-medium cursor-pointer">{t("Remove image")}</button> : null}
            {videoUrl ? <button type="submit" name="clearVideo" value="1" className="h-11 sm:h-9 px-3 rounded-xl border border-line text-[13px] font-medium cursor-pointer">{t("Remove video")}</button> : null}
            <Status state={state} />
          </div>
          <p className="text-xs text-muted">{t("A looping, muted video takes priority over the image. MP4/WebM/MOV, up to 15 MB.")}</p>
        </>
      )}
    </ActionForm>
  );
}
