"use client";

import type { Settings } from "@/lib/db/schema";
import { useTexts } from "@/components/Texts";
import { Field, inputCls } from "./ui";
import { DesignControls } from "./DesignControls";
import { BackgroundPicker } from "./BackgroundPicker";

/**
 * The "Design" field group of the Look settings form: default theme, design
 * controls and the background picker. Renders bare fields (no <form>) so a host
 * can place it inside its own settings <ActionForm action=updateSettings>.
 * The banner image lives in its own form — render <BannerImage> separately.
 */
export function DesignFields({ settings }: { settings: Settings }) {
  const t = useTexts();
  return (
    <div className="flex flex-col gap-3.5">
      <Field label={t("Default theme")} name="themeDefault">
        <select id="themeDefault" name="themeDefault" defaultValue={settings.themeDefault} className={inputCls}><option value="auto">{t("Auto (by local time)")}</option><option value="light">{t("Light")}</option><option value="dark">{t("Dark")}</option></select>
      </Field>
      <DesignControls settings={settings} />
      {/* Keyed on what the image form saves: a stale picker would switch the page back to the pattern on the next save. */}
      <BackgroundPicker key={`${settings.wallpaper}|${settings.wallpaperImageUrl}|${settings.wallpaperImageDesktopUrl}`} value={settings.background} wallpaper={settings.wallpaper} imageUrl={settings.wallpaperImageUrl ?? settings.wallpaperImageDesktopUrl} />
    </div>
  );
}
