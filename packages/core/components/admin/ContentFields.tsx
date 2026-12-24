"use client";

import type { Link, Settings } from "@/lib/db/schema";
import { useTexts } from "@/components/Texts";
import { Field, inputCls } from "./ui";

/**
 * The "Content" field group of the Look settings form. Renders bare fields (no
 * <form>) so a host can place it inside its own settings <ActionForm action=updateSettings>.
 * `errors` is the per-field error map from the action's failed ActionResult.fields.
 */
export function ContentFields({ settings, links, errors: f }: { settings: Settings; links: Link[]; errors?: Record<string, string> }) {
  const t = useTexts();
  const e = f ?? {};
  return (
    <div className="flex flex-col gap-3.5">
      <Field label={t("Display name")} name="displayName" error={e.displayName}><input id="displayName" name="displayName" defaultValue={settings.displayName} className={inputCls} required maxLength={80} /></Field>
      <Field label={t("Bio (≤ 160)")} name="bio" error={e.bio}><textarea id="bio" name="bio" defaultValue={settings.bio ?? ""} rows={2} maxLength={160} className={`${inputCls} h-auto py-3 resize-none`} /></Field>
      <Field label={t("Tagline")} name="tagline" error={e.tagline}><textarea id="tagline" name="tagline" defaultValue={settings.tagline ?? ""} rows={2} maxLength={200} className={`${inputCls} h-auto py-3 resize-none`} /></Field>
      <Field label={t("Quote (small, italic)")} name="quote" error={e.quote}><input id="quote" name="quote" defaultValue={settings.quote ?? ""} maxLength={200} className={inputCls} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("Primary button (lead link)")} name="leadLinkId">
          <select id="leadLinkId" name="leadLinkId" defaultValue={settings.leadLinkId ?? ""} className={inputCls}><option value="">{t("None")}</option>{links.filter((l) => l.display !== "icon").map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</select>
        </Field>
        <Field label={t("Button label")} name="ctaLabel" error={e.ctaLabel}><input id="ctaLabel" name="ctaLabel" defaultValue={settings.ctaLabel ?? ""} maxLength={40} placeholder={t("defaults to the link title")} className={inputCls} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("Site title (browser / share)")} name="siteTitle" error={e.siteTitle}><input id="siteTitle" name="siteTitle" defaultValue={settings.siteTitle ?? ""} maxLength={80} className={inputCls} /></Field>
        <Field label={t("Share description")} name="siteDescription" error={e.siteDescription}><input id="siteDescription" name="siteDescription" defaultValue={settings.siteDescription ?? ""} maxLength={200} className={inputCls} /></Field>
      </div>
      <Field label={t("Footer text")} name="footer" error={e.footer}><input id="footer" name="footer" defaultValue={settings.footer ?? ""} maxLength={80} className={inputCls} /></Field>
    </div>
  );
}
