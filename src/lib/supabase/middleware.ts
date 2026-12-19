import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";

const PUBLIC_PATHS = ["/login", "/auth", "/api/health"];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/**
 * Refreshes the Supabase auth session on every request and redirects
 * unauthenticated visitors away from protected routes. Must be called
 * from src/proxy.ts (Next.js 16+) — see that file for why the logic lives
 * here instead of directly in proxy.ts.
 *
 * If Supabase has not been configured yet (no .env.local), this passes
 * every request through unchanged rather than crashing, so the UI shell
 * remains reachable before the integration is wired up.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabasePublishableKey) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  // With Fluid compute, don't put this client in a global environment
  // variable. Always create a new one on each request.
  const supabase = createServerClient<Database>(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([key, value]) => supabaseResponse.headers.set(key, value));
      },
    },
  });

  // Do not run code between createServerClient and auth.getClaims(). A
  // mistake here can make it very hard to debug users being randomly
  // logged out. getClaims() verifies the token; getSession() does not and
  // must never be trusted in server-side code such as this.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (!user && !isPublicPath(request.nextUrl.pathname)) {
    if (request.nextUrl.pathname.startsWith("/api/")) {
      const english = request.cookies.get("prajasetu_locale")?.value === "en";
      const response = NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHENTICATED",
            message: english ? "Please sign in again." : "దయచేసి మళ్లీ ప్రవేశించండి.",
          },
        },
        { status: 401, headers: { "Cache-Control": "private, no-store" } },
      );
      for (const cookie of supabaseResponse.cookies.getAll()) response.cookies.set(cookie);
      return response;
    }
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // IMPORTANT: return the supabaseResponse object as-is (or copy its
  // cookies/headers onto a replacement) so the refreshed session reaches
  // both the server and the browser.
  return supabaseResponse;
}
