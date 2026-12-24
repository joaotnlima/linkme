"use client";

/* eslint-disable @next/next/no-img-element */
import type { Settings } from "@/lib/db/schema";
import { setAvatar } from "@/lib/actions";
import { useTexts } from "@/components/Texts";
import { ActionForm, Status } from "./ui";

const cardCls = "rounded-2xl border border-line bg-card p-4 flex flex-col gap-3";

/** Avatar upload card. Own server action (setAvatar) — not part of the settings form. */
export function ProfilePhotoForm({ settings }: { settings: Settings }) {
  const t = useTexts();
  const initials = settings.displayName.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
  return (
    <div className={cardCls}>
      <div className="flex items-center gap-3.5">
        {settings.avatarUrl ? <img src={settings.avatarUrl} alt="" className="w-[72px] h-[72px] rounded-full object-cover shrink-0" /> : <div className="w-[72px] h-[72px] rounded-full bg-accent text-[var(--on-accent,#fff)] flex items-center justify-center text-2xl font-bold shrink-0">{initials}</div>}
        <ActionForm action={setAvatar} className="flex flex-col gap-2 min-w-0">
          {(state, pending) => (
            <>
              <span className="text-sm font-semibold">{t("Profile photo")}</span>
              <span className="text-xs text-muted">{t("Square works best · ≤ 2 MB")}</span>
              <div className="flex gap-2 flex-wrap items-center">
                <label className="h-11 sm:h-9 px-3 rounded-xl bg-accent text-[var(--on-accent,#fff)] text-[13px] font-semibold flex items-center cursor-pointer">
                  {pending ? t("Uploading…") : t("Choose photo")}
                  <input type="file" name="avatar" accept="image/*" className="sr-only" onChange={(e) => e.currentTarget.form?.requestSubmit()} />
                </label>
                {settings.avatarUrl ? <button type="submit" name="clear" value="1" className="h-11 sm:h-9 px-3 rounded-xl border border-line text-[13px] font-medium cursor-pointer">{t("Use initials")}</button> : null}
                <Status state={state} />
              </div>
            </>
          )}
        </ActionForm>
      </div>
    </div>
  );
}
