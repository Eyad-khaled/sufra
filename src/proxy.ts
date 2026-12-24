import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Keeps staff sessions fresh: Supabase access tokens are short-lived, and only
 * here (not in Server Components) can a refreshed token be written back as a
 * cookie. Pages still check access themselves; this only refreshes.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list, headers) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
        // Cache headers that stop a CDN from serving one person's session to another.
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
      },
    },
  });

  // Nothing may run between creating the client and this call.
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  // Staff areas and auth flows only: guest menus and the landing page have no session to refresh.
  matcher: ["/app/:path*", "/kitchen/:path*", "/floor/:path*", "/login", "/signup", "/auth/:path*", "/api/staff/:path*", "/join/:path*", "/admin", "/receipt"],
};
