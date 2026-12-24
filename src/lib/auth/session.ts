import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

const RESTAURANT_COOKIE = "sufra_restaurant";

export type Role = "owner" | "manager" | "kitchen" | "waiter";

/** `anonymous` is a device that joined by invite link, with no email or password. */
export type User = { id: string; email: string; name: string; anonymous: boolean };

export type Membership = { restaurantId: string; slug: string; nameEn: string; nameAr: string; role: Role };

export type StaffContext = { user: User; membership: Membership; memberships: Membership[] };

const ROLES: readonly Role[] = ["owner", "manager", "kitchen", "waiter"];
const isRole = (value: string): value is Role => (ROLES as readonly string[]).includes(value);

/** The signed-in user, verified from their Supabase session. */
export const getUser = cache(async (): Promise<User | null> => {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  const metadata = (claims.user_metadata ?? {}) as { name?: unknown };
  const email = typeof claims.email === "string" ? claims.email : "";
  return {
    id: claims.sub,
    email,
    name: typeof metadata.name === "string" && metadata.name ? metadata.name : email.split("@")[0] ?? "",
    anonymous: claims.is_anonymous === true,
  };
});

export const getMemberships = cache(async (userId: string): Promise<Membership[]> => {
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from("memberships")
    .select("role, restaurants!inner(id, slug, name_en, name_ar, created_at)")
    .eq("user_id", userId);
  if (error) throw error;
  return data
    .filter((row) => isRole(row.role))
    .sort((a, b) => a.restaurants.created_at - b.restaurants.created_at)
    .map((row) => ({
      restaurantId: row.restaurants.id,
      slug: row.restaurants.slug,
      nameEn: row.restaurants.name_en,
      nameAr: row.restaurants.name_ar,
      role: row.role as Role,
    }));
});

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 365 * 86_400,
};

export const setActiveRestaurant = async (restaurantId: string) => {
  (await cookies()).set(RESTAURANT_COOKIE, restaurantId, cookieOptions);
};

/** The shared demo accounts. Their sessions never stand in for a real sign-in. */
export const isDemoUser = (user: Pick<User, "email">) => user.email.endsWith("@sufra.demo");

export const endSession = async () => {
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  (await cookies()).delete(RESTAURANT_COOKIE);
};

const activeMembership = async (memberships: Membership[]) => {
  const activeId = (await cookies()).get(RESTAURANT_COOKIE)?.value;
  return memberships.find((m) => m.restaurantId === activeId) ?? memberships[0];
};

/**
 * Every staff page goes through here: no session → login, no restaurant →
 * finish signing up, wrong role → the screen that role can use. The database
 * enforces the same rules again through Row Level Security.
 */
export const requireStaff = async (allowed: Role[], next = "/app"): Promise<StaffContext> => {
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  const memberships = await getMemberships(user.id);
  const membership = await activeMembership(memberships);
  if (!membership) redirect("/signup?step=restaurant");
  if (!allowed.includes(membership.role)) redirect(homeForRole(membership.role));
  return { user, membership, memberships };
};

/** Same check for route handlers and actions, which answer instead of redirecting. */
export const staffForApi = async (allowed: Role[]): Promise<StaffContext | null> => {
  const user = await getUser();
  if (!user) return null;
  const memberships = await getMemberships(user.id);
  const membership = await activeMembership(memberships);
  if (!membership || !allowed.includes(membership.role)) return null;
  return { user, membership, memberships };
};

export const homeForRole = (role: Role) => {
  if (role === "kitchen") return "/kitchen";
  if (role === "waiter") return "/floor";
  return "/app";
};
