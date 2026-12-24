"use client";

import { createContext, useContext, type ReactNode } from "react";

/** The core's own words in another language, by their English text. Without a provider, or
 *  for a text that is not in it, the English shows: nothing to set up for one language. */
export type TextMap = Record<string, string>;
const Ctx = createContext<TextMap>({});

export function Texts({ texts, children }: { texts: TextMap; children: ReactNode }) {
  return <Ctx.Provider value={texts}>{children}</Ctx.Provider>;
}

export type Say = (en: string, vars?: Record<string, string | number>) => string;
export function useTexts(): Say {
  const texts = useContext(Ctx);
  return (en, vars) => (Object.hasOwn(texts, en) ? texts[en]! : en).replace(/\{(\w+)\}/g, (all, k: string) => String(vars?.[k] ?? all));
}

/** One text, for server components. */
export function T({ children }: { children: string }) {
  return useTexts()(children);
}
