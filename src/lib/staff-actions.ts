"use server";

import { staffForApi } from "@/lib/auth/session";
import type { OrderStatus } from "@/lib/menu/types";
import { ORDER_STATUSES } from "@/lib/menu/types";
import { supabaseServer } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

/**
 * Each action calls a database function that checks the caller's role at the
 * order's restaurant and writes the change atomically. The database then
 * broadcasts it to every open screen.
 */
const call = async (fn: () => PromiseLike<{ data: string | null; error: { message: string } | null }>): Promise<Result> => {
  const { data, error } = await fn();
  if (error) {
    console.error(error);
    return { ok: false, error: "generic" };
  }
  return data === "ok" ? { ok: true } : { ok: false, error: data ?? "generic" };
};

export const setOrderStatus = async (orderId: string, status: OrderStatus): Promise<Result> => {
  if (!(await staffForApi(["owner", "manager", "kitchen", "waiter"]))) return { ok: false, error: "unauthorized" };
  if (!ORDER_STATUSES.includes(status)) return { ok: false, error: "invalid" };
  const supabase = await supabaseServer();
  return call(() => supabase.rpc("set_order_status", { p_order: String(orderId), p_status: status }));
};

/** Settles every served, unpaid order on a table and closes its bill request. */
export const settleTable = async (tableId: string): Promise<Result> => {
  if (!(await staffForApi(["owner", "manager", "waiter"]))) return { ok: false, error: "unauthorized" };
  const supabase = await supabaseServer();
  return call(() => supabase.rpc("settle_table", { p_table: String(tableId) }));
};

export const resolveRequest = async (requestId: string): Promise<Result> => {
  if (!(await staffForApi(["owner", "manager", "waiter"]))) return { ok: false, error: "unauthorized" };
  const supabase = await supabaseServer();
  return call(() => supabase.rpc("resolve_request", { p_request: String(requestId) }));
};

/** "86" an item: guests see it sell out immediately. */
export const setItemAvailable = async (itemId: string, available: boolean): Promise<Result> => {
  if (!(await staffForApi(["owner", "manager", "kitchen"]))) return { ok: false, error: "unauthorized" };
  const supabase = await supabaseServer();
  return call(() => supabase.rpc("set_item_available", { p_item: String(itemId), p_available: Boolean(available) }));
};
