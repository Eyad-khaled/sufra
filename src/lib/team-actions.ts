"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getUser, homeForRole, setActiveRestaurant, staffForApi, type Role } from "@/lib/auth/session";
import { supabaseServer } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

const INVITE_ROLES = ["manager", "kitchen", "waiter"] as const;
type InviteRole = (typeof INVITE_ROLES)[number];
const isInviteRole = (value: unknown): value is InviteRole => (INVITE_ROLES as readonly unknown[]).includes(value);

const manager = async () => {
  const staff = await staffForApi(["owner", "manager"]);
  if (!staff) throw new Error("Not allowed");
  return { staff, db: await supabaseServer() };
};

/** The database message for a refused call, mapped to the codes the screens translate. */
const code = (message: string) => {
  if (message.includes("too many")) return "too-many";
  if (message.includes("not allowed")) return "not-allowed";
  return "generic";
};

export const createInvite = async (input: { role: string; label: string }): Promise<Result> => {
  const { staff, db } = await manager();
  if (!isInviteRole(input.role)) return { ok: false, error: "generic" };
  const { error } = await db.rpc("create_staff_invite", {
    p_restaurant: staff.membership.restaurantId,
    p_role: input.role,
    p_label: String(input.label ?? "").slice(0, 40),
  });
  if (error) return { ok: false, error: code(error.message) };
  revalidatePath("/app/staff");
  return { ok: true };
};

export const revokeInvite = async (inviteCode: string): Promise<Result> => {
  const { db } = await manager();
  const { data, error } = await db.rpc("revoke_staff_invite", { p_code: inviteCode });
  if (error || !data) return { ok: false, error: "generic" };
  revalidatePath("/app/staff");
  return { ok: true };
};

export const removeMember = async (userId: string): Promise<Result> => {
  const { staff, db } = await manager();
  const { data, error } = await db.rpc("remove_staff", { p_restaurant: staff.membership.restaurantId, p_user: userId });
  if (error) return { ok: false, error: "generic" };
  if (data !== "ok") return { ok: false, error: data === "not-allowed" ? "not-allowed" : "generic" };
  revalidatePath("/app/staff");
  return { ok: true };
};

export type JoinState = { error: "invalid" | "already" | "disabled" | "generic" } | null;

/**
 * Opened on the device that needs access. With no session it signs in
 * anonymously first (a real Supabase user with no email), then trades the
 * invite for a membership and lands on that role's screen.
 */
export const joinWithInvite = async (_state: JoinState, form: FormData): Promise<JoinState> => {
  const inviteCode = String(form.get("code") ?? "");
  const name = String(form.get("name") ?? "").trim().slice(0, 40);
  const db = await supabaseServer();

  const signedIn = !!(await getUser());
  if (!signedIn) {
    const { error } = await db.auth.signInAnonymously({ options: { data: { name } } });
    if (error) return { error: error.code === "anonymous_provider_disabled" ? "disabled" : "generic" };
  }

  const { data, error } = await db.rpc("accept_staff_invite", { p_code: inviteCode });
  if (error) {
    // Don't leave a device signed in to nothing.
    if (!signedIn) await db.auth.signOut();
    if (error.message.includes("already member")) return { error: "already" };
    if (error.message.includes("invalid invite")) return { error: "invalid" };
    return { error: "generic" };
  }
  const joined = data[0];
  if (!joined) return { error: "generic" };
  await setActiveRestaurant(joined.restaurant_id);
  redirect(homeForRole(joined.role as Role));
};
