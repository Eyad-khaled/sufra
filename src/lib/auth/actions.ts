"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { notifyNewRestaurant } from "@/lib/notify";
import { DEMO_PASSWORD } from "@/lib/db/seed-data";
import type { Json } from "@/lib/supabase/database.types";
import { siteUrl } from "@/lib/supabase/env";
import { supabaseEmailLinks, supabaseServer } from "@/lib/supabase/server";
import { PRESETS } from "@/lib/theme";
import { endSession, getMemberships, getUser, homeForRole, isDemoUser, setActiveRestaurant, type Role } from "./session";

export type AuthState =
  | { error?: "badLogin" | "emailTaken" | "weakPassword" | "missing" | "checkEmail" | "notConfirmed" | "resent" | "resendWait"; email?: string }
  | undefined;

const safeNext = (value: FormDataEntryValue | null) => {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : null;
};

export const login = async (_state: AuthState, form: FormData): Promise<AuthState> => {
  const supabase = await supabaseServer();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: String(form.get("password") ?? "") });
  // Supabase only says this after checking the password, so it reveals nothing to a stranger.
  if (error?.code === "email_not_confirmed") return { error: "notConfirmed", email };
  if (error || !data.user) return { error: "badLogin" };
  const memberships = await getMemberships(data.user.id);
  redirect(safeNext(form.get("next")) ?? (memberships[0] ? homeForRole(memberships[0].role) : "/signup?step=restaurant"));
};

/** Sends the sign-up confirmation email again; each new email cancels the link in the one before. */
export const resendConfirmation = async (_state: AuthState, form: FormData): Promise<AuthState> => {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!email.includes("@")) return { error: "missing" };
  const supabase = supabaseEmailLinks();
  const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: `${siteUrl()}/auth/confirm` } });
  if (error) return { error: error.status === 429 ? "resendWait" : "missing", email };
  return { error: "resent", email };
};

/** One-click entry into the demo restaurant as a given role. */
export const demoLogin = async (form: FormData) => {
  const role = String(form.get("role")) as Role;
  const email = role === "kitchen" ? "kitchen@sufra.demo" : role === "waiter" ? "waiter@sufra.demo" : "owner@sufra.demo";
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: DEMO_PASSWORD });
  if (error || !data.user) redirect("/login");
  const slug = String(form.get("restaurant") ?? "ooze");
  const membership = (await getMemberships(data.user.id)).find((m) => m.slug === slug);
  if (membership) await setActiveRestaurant(membership.restaurantId);
  redirect(homeForRole(role));
};

export const logout = async () => {
  await endSession();
  redirect("/login");
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32) || "restaurant";

const STARTER_MENU = [
  { en: "Mains", ar: "الأطباق الرئيسية", items: [["House burger", "برجر البيت", "Beef patty, cheddar, house sauce.", "لحم، شيدر وصوص البيت.", 220], ["Grilled chicken", "فراخ مشوية", "Half chicken, garlic sauce, fries.", "نص فرخة، ثومية وبطاطس.", 260]] },
  { en: "Drinks", ar: "مشروبات", items: [["Fresh lemonade", "ليمون فريش", "Squeezed to order.", "بيتعصر وقت الطلب.", 55], ["Turkish coffee", "قهوة تركي", "With cardamom.", "بالحبهان.", 45]] },
] as const;

export type PendingRestaurant = { nameEn: string; nameAr: string; preset: string; tables: number; sample: boolean };

const readRestaurant = (form: FormData): PendingRestaurant => {
  const nameEn = String(form.get("nameEn") ?? "").trim().slice(0, 60);
  return {
    nameEn,
    nameAr: String(form.get("nameAr") ?? "").trim().slice(0, 60) || nameEn,
    preset: String(form.get("preset") ?? "smash"),
    tables: Math.min(60, Math.max(1, Number(form.get("tables")) || 8)),
    sample: form.get("sample") === "on",
  };
};

/** Creates the restaurant for the signed-in user; the database makes them its owner. */
export const createRestaurantFor = async (pending: PendingRestaurant) => {
  const supabase = await supabaseServer();
  const theme = (PRESETS.find((preset) => preset.key === pending.preset) ?? PRESETS[0]!).theme;
  const menu = STARTER_MENU.map((category) => ({
    en: category.en,
    ar: category.ar,
    items: pending.sample ? category.items.map(([en, ar, descEn, descAr, price]) => ({ en, ar, descEn, descAr, price: price * 100 })) : [],
  }));
  const { data, error } = await supabase.rpc("create_restaurant", {
    p_slug: slugify(pending.nameEn),
    p_name_en: pending.nameEn,
    p_name_ar: pending.nameAr,
    p_theme: theme as unknown as Json,
    p_tables: pending.tables,
    p_menu: menu as unknown as Json,
  });
  if (error || !data) throw new Error(error?.message ?? "Could not create the restaurant");
  await setActiveRestaurant(data);
  // Ping the Sufra team once the response is on its way, so sign-up never waits on it.
  const owner = await getUser();
  after(() =>
    notifyNewRestaurant({ nameEn: pending.nameEn, nameAr: pending.nameAr, tables: pending.tables, ownerName: owner?.name ?? "", ownerEmail: owner?.email ?? "" }),
  );
  return data;
};

export const signup = async (_state: AuthState, form: FormData): Promise<AuthState> => {
  // Someone already signed in without a restaurant only needs the restaurant part.
  let current = await getUser();
  if (current && isDemoUser(current)) {
    // Leave the demo first, so the new account isn't mixed up with it.
    await endSession();
    current = null;
  }
  const existing = current && (await getMemberships(current.id)).length === 0 ? current : null;
  const name = String(form.get("name") ?? "").trim().slice(0, 60);
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 120);
  const password = String(form.get("password") ?? "");
  const pending = readRestaurant(form);

  if (!pending.nameEn || (!existing && (!name || !email.includes("@")))) return { error: "missing" };
  if (!existing && password.length < 8) return { error: "weakPassword" };

  if (!existing) {
    const supabase = supabaseEmailLinks();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // The restaurant is created once the email is confirmed (see /auth/confirm).
        data: { name, pending_restaurant: pending },
        emailRedirectTo: `${siteUrl()}/auth/confirm`,
      },
    });
    if (error) return { error: error.code === "weak_password" ? "weakPassword" : error.code === "user_already_exists" ? "emailTaken" : "missing" };
    // Supabase hides existing accounts behind a fake success: no identities means taken.
    if (data.user && data.user.identities?.length === 0) return { error: "emailTaken" };
    if (!data.session) return { error: "checkEmail" };
  }

  await createRestaurantFor(pending);
  redirect("/app?welcome=1");
};
