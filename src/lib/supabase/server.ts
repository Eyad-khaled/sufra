import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { supabaseKey, supabaseUrl } from "./env";

/**
 * The signed-in staff member's client: requests carry their session, so Row
 * Level Security decides what they can read and write. One per request.
 */
export const supabaseServer = cache(async () => {
  const store = await cookies();
  return createServerClient<Database>(supabaseUrl(), supabaseKey(), {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Server Components can't write cookies; the proxy refreshes the session instead.
        }
      },
    },
  });
});

/**
 * For sign-up and resend only. The cookie client above always uses PKCE, whose
 * email links work only in the browser that signed up. Here the email carries a
 * plain one-time token that /auth/confirm can redeem on any device.
 */
export const supabaseEmailLinks = () =>
  createClient<Database>(supabaseUrl(), supabaseKey(), {
    auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

const globalForPublic = globalThis as unknown as { __sufraPublic?: ReturnType<typeof createClient<Database>> };

/**
 * No session at all: what any guest or visitor may see. Public menu tables and
 * the guest functions, which check the table token themselves.
 */
export const supabasePublic = () => {
  globalForPublic.__sufraPublic ??= createClient<Database>(supabaseUrl(), supabaseKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return globalForPublic.__sufraPublic;
};
