export type Locale = "en" | "ar";

/** Converts pounds to piasters. Accepts "125", "125.5", 125. */
export const toMinor = (pounds: number | string): number => Math.round(Number(pounds) * 100);

export const toMajor = (minor: number): number => minor / 100;

/** Percentage of an amount, rounded to the nearest piaster. */
export const percentOf = (minor: number, pct: number): number => Math.round((minor * pct) / 100);

const numberLocale = (locale: Locale, arabicDigits: boolean) =>
  locale === "ar" ? (arabicDigits ? "ar-EG" : "ar-EG-u-nu-latn") : "en-EG";

export const formatNumber = (value: number, locale: Locale, arabicDigits = true) =>
  new Intl.NumberFormat(numberLocale(locale, arabicDigits)).format(value);

/** "EGP 285" / "٢٨٥ ج.م" — whole pounds unless there are piasters. */
export const formatMoney = (minor: number, locale: Locale, arabicDigits = true) => {
  const major = toMajor(minor);
  const digits = Number.isInteger(major) ? 0 : 2;
  const amount = new Intl.NumberFormat(numberLocale(locale, arabicDigits), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(major);
  return locale === "ar" ? `${amount} ج.م` : `EGP ${amount}`;
};
