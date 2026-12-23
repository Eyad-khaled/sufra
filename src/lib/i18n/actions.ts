"use server";

import { cookies } from "next/headers";
import { isLocale, LOCALE_COOKIE } from "./server";

export const setLocale = async (locale: string) => {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, { path: "/", maxAge: 365 * 86_400, sameSite: "lax" });
};
