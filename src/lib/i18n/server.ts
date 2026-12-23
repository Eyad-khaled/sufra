import "server-only";
import { cookies } from "next/headers";
import type { Locale } from "@/lib/money";

export const LOCALE_COOKIE = "sufra_locale";

export const isLocale = (value: unknown): value is Locale => value === "en" || value === "ar";

/** The visitor's chosen language, or `fallback` if they haven't picked one. */
export const getLocale = async (fallback: Locale = "en"): Promise<Locale> => {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : fallback;
};
