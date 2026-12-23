"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Locale } from "@/lib/money";
import { makeI18n, type I18n } from "./format";

export { makeI18n, type I18n };

const I18nContext = createContext<I18n>(makeI18n("en"));

export const I18nProvider = ({ locale, arabicDigits = true, children }: { locale: Locale; arabicDigits?: boolean; children: ReactNode }) => {
  const value = useMemo(() => makeI18n(locale, arabicDigits), [locale, arabicDigits]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export const useI18n = () => useContext(I18nContext);
