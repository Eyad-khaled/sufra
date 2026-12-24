"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth/session";
import { supabaseServer } from "@/lib/supabase/server";

/** Approve a restaurant (guests can order) or take it offline. The database checks the caller is a platform admin. */
export const setApproved = async (restaurantId: string, approved: boolean): Promise<{ ok: boolean }> => {
  if (!(await getUser())) return { ok: false };
  const db = await supabaseServer();
  const { data, error } = await db.rpc("set_restaurant_approved", { p_restaurant: String(restaurantId), p_approved: approved === true });
  if (error || data !== "ok") return { ok: false };
  revalidatePath("/admin");
  return { ok: true };
};
