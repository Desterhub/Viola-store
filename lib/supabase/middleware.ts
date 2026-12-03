import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  USER_SESSION_COOKIE,
  verifyAdminSessionToken,
  verifyUserSessionToken,
} from "@/lib/auth/admin-session";

function hasValidLocalSupabaseCookie(cookies: Array<{ name: string; value: string }>): boolean {
  const tokenCookies = cookies.filter(
    (c) => c.name.startsWith("sb-") && c.name.includes("-auth-token") && c.value
  );
  if (tokenCookies.length === 0) return false;

  // Accept presence of Supabase SSR auth cookie without making blocking Edge network requests
  return tokenCookies.some((c) => c.value.length > 20);
}

export async function updateSession(request: NextRequest) {
  const response = NextResponse.next({ request });
  const pathname = request.nextUrl.pathname;

  // Never block login page itself
  if (pathname === "/admin/login") {
    return response;
  }

  const adminToken = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  const fallbackAdmin = await verifyAdminSessionToken(adminToken);

  const userToken = request.cookies.get(USER_SESSION_COOKIE)?.value;
  const fallbackUser = await verifyUserSessionToken(userToken);

  const hasSupabaseSessionCookie = hasValidLocalSupabaseCookie(request.cookies.getAll());
  const isAuthenticated = Boolean(fallbackAdmin || fallbackUser || hasSupabaseSessionCookie);

  // 1. Customer protected routes (/account/*, /checkout)
  if (pathname.startsWith("/account") || pathname === "/checkout") {
    if (!isAuthenticated) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("next", pathname);
      if (pathname === "/checkout") {
        url.searchParams.set("reason", "purchase");
      }
      return NextResponse.redirect(url);
    }
    return response;
  }

  // 2. Admin routes (/admin/* except /admin/login): verify signed admin session locally (0ms, no network calls)
  if (pathname.startsWith("/admin")) {
    if (!fallbackAdmin) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      if (!fallbackUser && !hasSupabaseSessionCookie) {
        url.searchParams.set("next", pathname);
      } else {
        url.searchParams.set("error", "unauthorized");
      }
      return NextResponse.redirect(url);
    }
    return response;
  }

  return response;
}
