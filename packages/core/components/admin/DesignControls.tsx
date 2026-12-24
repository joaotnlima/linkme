"use client";

import { useEffect, useRef, useState } from "react";
import type { Settings } from "@/lib/db/schema";
import { POPULAR_FONTS } from "@/lib/font-options";
import { useTexts } from "@/components/Texts";
import { inputCls } from "./ui";

/** The choice that is on, the same in every picker. */
const SELECTED = "border-accent bg-accent/10 text-accent";

// Hidden input driven by state — dispatches a bubbling `input` event on change so
// the live preview (which reads the form on input/change) updates instantly.
function Segmented<T extends string>({ name, value, onChange, options }: { name: string; value: T; onChange: (v: T) => void; options: { v: T; label: string }[] }) {
  const t = useTexts();
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.dispatchEvent(new Event("input", { bubbles: true })); }, [value]);
  return (
    <div className="flex flex-wrap bg-bg border border-line rounded-xl p-[3px] gap-[3px]">
      <input ref={ref} type="hidden" name={name} value={value} />
      {options.map((o) => (
        <button key={o.v} type="button" onClick={() => onChange(o.v)} aria-pressed={o.v === value}
          className={`flex-[1_0_auto] max-w-full min-h-11 sm:min-h-9 px-2 rounded-lg border text-[13px] leading-tight font-semibold transition cursor-pointer ${o.v === value ? SELECTED : "border-transparent text-muted hover:text-ink"}`}>
          {t(o.label)}
        </button>
      ))}
    </div>
  );
}

function Color({ name, label, initial, fallback }: { name: string; label: string; initial: string | null; fallback: string }) {
  const t = useTexts();
  const [v, setV] = useState(initial && /^#[0-9a-fA-F]{6}$/.test(initial) ? initial : fallback);
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-ink">{t(label)}</span>
      <span className="flex items-center gap-2">
        <input type="color" name={name} value={v} onChange={(e) => setV(e.target.value)} className="w-11 h-11 rounded-xl border border-line bg-card cursor-pointer p-1" aria-label={t(label)} />
        <span className="text-[13px] font-mono text-muted">{v}</span>
      </span>
    </label>
  );
}

const Label = ({ children }: { children: React.ReactNode }) => <span className="text-sm font-semibold text-ink">{children}</span>;

// Optional colour: a hidden input carries the hex when "Custom" is on, "" otherwise (= theme default).
function ColorOrDefault({ name, label, initial, fallback }: { name: string; label: string; initial: string | null; fallback: string }) {
  const valid = initial && /^#[0-9a-fA-F]{6}$/.test(initial);
  const t = useTexts();
  const [on, setOn] = useState(!!valid);
  const [v, setV] = useState(valid ? (initial as string) : fallback);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.dispatchEvent(new Event("input", { bubbles: true })); }, [on, v]);
  return (
    <div className="flex flex-col gap-1.5">
      <Label>{t(label)}</Label>
      <input ref={ref} type="hidden" name={name} value={on ? v : ""} />
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => setOn((o) => !o)} aria-pressed={on} className={`h-11 sm:h-9 px-3 rounded-lg text-[13px] font-semibold border cursor-pointer ${on ? SELECTED : "border-line text-muted"}`}>{on ? t("Custom") : t("Theme default")}</button>
        {on ? <input type="color" value={v} onChange={(e) => setV(e.target.value)} className="w-11 h-11 sm:h-9 rounded-lg border border-line bg-card cursor-pointer p-1" aria-label={t(label)} /> : null}
        {on ? <span className="text-[13px] font-mono text-muted">{v}</span> : null}
      </div>
    </div>
  );
}

// Font dropdown: Default, Mono, the popular Google fonts, plus any custom value already set.
function FontSelect({ name, value, onChange }: { name: string; value: string; onChange: (v: string) => void }) {
  const t = useTexts();
  // "default" and nothing are the same font.
  if (value === "default") value = "";
  const known = ["", "mono", ...POPULAR_FONTS];
  const extra = value && !known.includes(value) ? [value] : [];
  return (
    <select name={name} value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>
      <option value="">{t("Default (system)")}</option>
      <option value="mono">{t("Monospace")}</option>
      {[...extra, ...POPULAR_FONTS].map((fo) => <option key={fo} value={fo} style={{ fontFamily: `'${fo}', sans-serif` }}>{fo}</option>)}
    </select>
  );
}

// Shown only when hover = "color". The hidden input carries the hex while active, "" otherwise.
function HoverColorField({ initial, show }: { initial: string | null; show: boolean }) {
  const valid = initial && /^#[0-9a-fA-F]{6}$/.test(initial);
  const t = useTexts();
  const [v, setV] = useState(valid ? (initial as string) : "#0e7c66");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.dispatchEvent(new Event("input", { bubbles: true })); }, [v, show]);
  return (
    <div className={`flex-col gap-1.5 ${show ? "flex" : "hidden"}`}>
      <Label>{t("Hover colour")}</Label>
      <input ref={ref} type="hidden" name="buttonHoverColor" value={show ? v : ""} />
      <span className="flex items-center gap-2">
        <input type="color" value={v} onChange={(e) => setV(e.target.value)} className="w-11 h-11 rounded-xl border border-line bg-card cursor-pointer p-1" aria-label={t("Hover colour")} />
        <span className="text-[13px] font-mono text-muted">{v}</span>
      </span>
    </div>
  );
}

export function DesignControls({ settings }: { settings: Settings }) {
  const t = useTexts();
  const [style, setStyle] = useState(settings.buttonStyle as "solid" | "glass" | "outline");
  const [radius, setRadius] = useState(settings.buttonRadius as "sharp" | "rounded" | "pill");
  const [shape, setShape] = useState(settings.profileShape as "circle" | "rounded" | "squircle" | "burst");
  const [hDesktop, setHDesktop] = useState(settings.layout);
  const [hMobile, setHMobile] = useState(settings.layoutMobile);
  const [fontBody, setFontBody] = useState(settings.fontBody);
  const [fontHeading, setFontHeading] = useState(settings.fontHeading);
  const [btnBorder, setBtnBorder] = useState(settings.buttonBorder as "none" | "thin" | "thick");
  const [btnShadow, setBtnShadow] = useState(settings.buttonShadow as "none" | "soft" | "hard");
  const [btnHover, setBtnHover] = useState(settings.buttonHover as "none" | "grow" | "lift" | "color");
  const [bannerH, setBannerH] = useState(settings.bannerHeight as "sm" | "md" | "lg" | "xl");

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-line bg-card p-4">
      <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">{t("Design")}</span>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5">
          <Label>{t("Header · Mobile")}</Label>
          <select name="layoutMobile" value={hMobile} onChange={(e) => setHMobile(e.target.value)} className={inputCls}>
            <option value="classic">{t("Classic")}</option>
            <option value="hero">{t("Hero")}</option>
            <option value="callout">{t("Callout")}</option>
            <option value="banner">{t("Banner")}</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <Label>{t("Header · Desktop")}</Label>
          <select name="layout" value={hDesktop} onChange={(e) => setHDesktop(e.target.value)} className={inputCls}>
            <option value="editorial">{t("Editorial")}</option>
            <option value="classic">{t("Classic")}</option>
            <option value="hero">{t("Hero")}</option>
            <option value="callout">{t("Callout")}</option>
            <option value="banner">{t("Banner")}</option>
          </select>
        </label>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>{t("Banner height")} <span className="font-normal text-muted">· {t("for the Banner header")}</span></Label>
        <Segmented name="bannerHeight" value={bannerH} onChange={setBannerH} options={[{ v: "sm", label: "Short" }, { v: "md", label: "Medium" }, { v: "lg", label: "Tall" }, { v: "xl", label: "XL" }]} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>{t("Profile shape")}</Label>
        <Segmented name="profileShape" value={shape} onChange={setShape} options={[{ v: "circle", label: "Circle" }, { v: "rounded", label: "Rounded" }, { v: "squircle", label: "Squircle" }, { v: "burst", label: "Burst" }]} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Color name="accentLight" label="Accent · light" initial={settings.accentLight} fallback="#0e7c66" />
        <Color name="accentDark" label="Accent · dark" initial={settings.accentDark} fallback="#3ccba8" />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>{t("Button style")}</Label>
        <Segmented name="buttonStyle" value={style} onChange={setStyle} options={[{ v: "solid", label: "Solid" }, { v: "glass", label: "Glass" }, { v: "outline", label: "Outline" }]} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>{t("Button roundness")}</Label>
        <Segmented name="buttonRadius" value={radius} onChange={setRadius} options={[{ v: "sharp", label: "Sharp" }, { v: "rounded", label: "Rounded" }, { v: "pill", label: "Pill" }]} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <ColorOrDefault name="buttonBg" label="Card background" initial={settings.buttonBg} fallback="#16161a" />
        <ColorOrDefault name="featuredBg" label="Featured background" initial={settings.featuredBg} fallback="#0e7c66" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>{t("Button border")}</Label>
        <Segmented name="buttonBorder" value={btnBorder} onChange={setBtnBorder} options={[{ v: "none", label: "None" }, { v: "thin", label: "Thin" }, { v: "thick", label: "Thick" }]} />
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label>{t("Shadow")}</Label>
          <Segmented name="buttonShadow" value={btnShadow} onChange={setBtnShadow} options={[{ v: "none", label: "None" }, { v: "soft", label: "Soft" }, { v: "hard", label: "Hard" }]} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{t("Hover")}</Label>
          <Segmented name="buttonHover" value={btnHover} onChange={setBtnHover} options={[{ v: "none", label: "None" }, { v: "grow", label: "Grow" }, { v: "lift", label: "Lift" }, { v: "color", label: "Colour" }]} />
        </div>
      </div>
      <HoverColorField initial={settings.buttonHoverColor} show={btnHover === "color"} />

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5"><Label>{t("Body font")}</Label><FontSelect name="fontBody" value={fontBody} onChange={setFontBody} /></label>
        <label className="flex flex-col gap-1.5"><Label>{t("Heading font")}</Label><FontSelect name="fontHeading" value={fontHeading} onChange={setFontHeading} /></label>
      </div>
    </div>
  );
}
