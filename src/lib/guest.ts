import "server-only";
import { cookies } from "next/headers";

export const GUEST_COOKIE = "sufra_guest";

/**
 * The guest's session id from their cookie, if any. The database only honours
 * it for the table it was created at, so a guest who moves to another table
 * starts fresh and never sees another table's orders.
 */
export const guestSessionId = async (): Promise<string | null> => (await cookies()).get(GUEST_COOKIE)?.value ?? null;

/** Normalises Arabic-Indic digits and separators: "٠١٠ ١٢٣٤-٥٦٧٨" → "01012345678". */
export const normalisePhone = (input: string): string =>
  input
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[\s\-().]/g, "");

export const isValidPhone = (phone: string) => /^\+?\d{8,15}$/.test(phone);
