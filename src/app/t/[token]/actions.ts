"use server";

import { cookies } from "next/headers";
import { GUEST_COOKIE, guestSessionId, isValidPhone, normalisePhone } from "@/lib/guest";
import type { Selections } from "@/lib/menu/types";
import { supabasePublic } from "@/lib/supabase/server";

export type OrderLineInput = { itemId: string; qty: number; selections: Selections; note: string };

export type PlaceOrderInput = {
  token: string;
  lines: OrderLineInput[];
  note: string;
  identity: { name: string; phone: string; remember: boolean } | null;
};

export type PlaceOrderResult =
  | { ok: true; orderId: string; number: number }
  | { ok: false; error: "bad-table" | "empty" | "name" | "phone" | "invalid" | "not-live" | "generic" }
  | { ok: false; error: "unavailable"; itemIds: string[] };

type PlaceOrderResponse =
  | { ok: true; orderId: string; number: number; sessionId: string }
  | { ok: false; error: Exclude<PlaceOrderResult, { ok: true }>["error"]; itemIds?: string[] };

const MAX_LINES = 30;
const clip = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/**
 * The database function `place_order` re-checks everything: the table token,
 * each item's availability, every option rule, and every price. Here we only
 * shape the input and keep the guest's session cookie.
 */
export const placeOrder = async (input: PlaceOrderInput): Promise<PlaceOrderResult> => {
  const lines = Array.isArray(input.lines) ? input.lines.slice(0, MAX_LINES) : [];
  if (lines.length === 0) return { ok: false, error: "empty" };

  const name = input.identity ? clip(input.identity.name, 40) : "";
  const phone = input.identity ? normalisePhone(clip(input.identity.phone, 24)) : "";
  if (input.identity && !name) return { ok: false, error: "name" };
  if (input.identity && !isValidPhone(phone)) return { ok: false, error: "phone" };

  const { data, error } = await supabasePublic().rpc("place_order", {
    p_token: clip(input.token, 64),
    p_session: (await guestSessionId()) ?? "",
    p_lines: lines.map((line) => ({
      itemId: String(line.itemId),
      qty: Math.trunc(Number(line.qty)),
      selections: line.selections ?? {},
      note: clip(line.note, 140),
    })),
    p_note: clip(input.note, 280),
    p_name: name,
    p_phone: phone,
  });
  if (error?.message.includes("not-live")) return { ok: false, error: "not-live" };
  if (error || !data) {
    console.error("placeOrder failed", error);
    return { ok: false, error: "generic" };
  }

  const result = data as PlaceOrderResponse;
  if (!result.ok) {
    return result.error === "unavailable" ? { ok: false, error: "unavailable", itemIds: result.itemIds ?? [] } : { ok: false, error: result.error };
  }

  (await cookies()).set(GUEST_COOKIE, result.sessionId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    // "Remember me" keeps the session for a month; otherwise it ends with the visit.
    maxAge: input.identity?.remember ? 30 * 86_400 : 6 * 3_600,
  });
  return { ok: true, orderId: result.orderId, number: result.number };
};

/** Rate this visit. The database checks the guest really ordered at this table. */
export const submitReview = async (token: string, rating: number, comment: string) => {
  const stars = Math.trunc(Number(rating));
  if (!(stars >= 1 && stars <= 5)) return { ok: false as const };
  const { data, error } = await supabasePublic().rpc("submit_review", {
    p_token: clip(token, 64),
    p_session: (await guestSessionId()) ?? "",
    p_rating: stars,
    p_comment: clip(comment, 600),
  });
  return { ok: !error && data === "ok" };
};

/** Call a waiter or ask for the bill. One open request per kind per table. */
export const requestService = async (token: string, kind: "waiter" | "bill") => {
  if (kind !== "waiter" && kind !== "bill") return { ok: false as const };
  const { data, error } = await supabasePublic().rpc("request_service", { p_token: clip(token, 64), p_kind: kind });
  return { ok: !error && data === true };
};
