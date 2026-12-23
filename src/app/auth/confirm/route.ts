import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createRestaurantFor, type PendingRestaurant } from "@/lib/auth/actions";
import { getMemberships, homeForRole } from "@/lib/auth/session";
import { supabaseServer } from "@/lib/supabase/server";

/**
 * Where confirmation emails land. Exchanges the link for a session, then opens
 * the restaurant the person described when they signed up.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const supabase = await supabaseServer();
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error("missing code") };
  if (error) return NextResponse.redirect(new URL("/login?confirm=failed", url.origin));

  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return NextResponse.redirect(new URL("/login", url.origin));

  const memberships = await getMemberships(user.id);
  if (memberships[0]) return NextResponse.redirect(new URL(homeForRole(memberships[0].role), url.origin));

  const pending = user.user_metadata?.pending_restaurant as PendingRestaurant | undefined;
  if (!pending?.nameEn) return NextResponse.redirect(new URL("/signup?step=restaurant", url.origin));
  await createRestaurantFor(pending);
  await supabase.auth.updateUser({ data: { pending_restaurant: null } });
  return NextResponse.redirect(new URL("/app?welcome=1", url.origin));
}
