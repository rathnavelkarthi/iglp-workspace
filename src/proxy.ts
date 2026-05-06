import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseProxyClient } from "@/lib/supabase/proxy-client";

/**
 * Next.js 16 Proxy (was Middleware in v15).
 * Runs before every matched request — refreshes Supabase session,
 * guards protected routes, and redirects unauthenticated users.
 */
export async function proxy(request: NextRequest) {
  const { supabase, response } = createSupabaseProxyClient(request);

  // Refresh session if expired (writes Set-Cookie to `response`)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isAppRoute =
    pathname.startsWith("/app") || pathname.startsWith("/admin");
  const isAuthRoute = pathname === "/login" || pathname.startsWith("/auth");

  // Not logged in + hitting protected area → /login
  if (!user && isAppRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Logged in + visiting /login → send to app
  if (user && isAuthRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/app";
    url.searchParams.delete("next");
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  // Run on everything except static assets & image optimizer
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
