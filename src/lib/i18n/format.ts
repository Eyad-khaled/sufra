import { formatMoney, formatNumber, type Locale } from "@/lib/money";
import { translator, type Translate } from "./messages";

export type I18n = {
  locale: Locale;
  dir: "ltr" | "rtl";
  t: Translate;
  money: (minor: number) => string;
  num: (value: number) => string;
  /** Picks the field for the current language, falling back to the other one. */
  pick: (en: string, ar: string) => string;
  time: (epochMs: number) => string;
};

export const makeI18n = (locale: Locale, arabicDigits = true): I18n => ({
  locale,
  dir: locale === "ar" ? "rtl" : "ltr",
  t: translator(locale),
  money: (minor) => formatMoney(minor, locale, arabicDigits),
  num: (value) => formatNumber(value, locale, arabicDigits),
  pick: (en, ar) => (locale === "ar" ? ar || en : en || ar),
  time: (epochMs) =>
    new Intl.DateTimeFormat(locale === "ar" ? (arabicDigits ? "ar-EG" : "ar-EG-u-nu-latn") : "en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(epochMs),
});

