import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  USER_SESSION_COOKIE,
  verifyAdminSessionToken,
  verifyUserSessionToken,
} from "@/lib/auth/admin-session";
import { createFastSupabaseFetch } from "./fetch";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const adminToken = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  const fallbackAdmin = await verifyAdminSessionToken(adminToken);

  const userToken = request.cookies.get(USER_SESSION_COOKIE)?.value;
  const fallbackUser = await verifyUserSessionToken(userToken);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder_anon_key";

  const pathname = request.nextUrl.pathname;

  const isAuthRoute =
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password" ||
    pathname === "/admin/login";

  const allCookies = request.cookies.getAll();
  const hasSupabaseCookie = allCookies.some((c) => c.name.startsWith("sb-"));

  let user: { id: string } | null = null;
  let supabase: ReturnType<typeof createServerClient> | null = null;

  if (!supabaseUrl.includes("placeholder") && hasSupabaseCookie) {
    supabase = createServerClient(supabaseUrl, supabaseKey, {
      global: {
        fetch: createFastSupabaseFetch(1200),
      },
      cookies: {
        getAll() {
          return allCookies;
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    });

    try {
      const {
        data: { user: supabaseUser },
      } = await supabase.auth.getUser();
      user = supabaseUser ?? null;
    } catch {
      user = null;
    }
  }

  const isAuthenticated = Boolean(user || fallbackAdmin || fallbackUser);

  // 1. If user is logged in and visits an auth page (login/signup), redirect appropriately
  if (isAuthenticated && isAuthRoute && pathname !== "/reset-password") {
    const url = request.nextUrl.clone();
    url.pathname = fallbackAdmin && !user ? "/admin" : "/";
    return NextResponse.redirect(url);
  }

  // 2. Protected routes that require customer login:
  const isCustomerProtectedRoute =
    pathname.startsWith("/account") || pathname === "/checkout";

  if (!isAuthenticated && isCustomerProtectedRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    if (pathname === "/checkout") {
      url.searchParams.set("reason", "purchase");
    }
    return NextResponse.redirect(url);
  }

  // 3. Protect /admin routes (except /admin/login)
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    if (!isAuthenticated) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }

    if (fallbackAdmin) {
      return supabaseResponse;
    }

    if (!user && fallbackUser) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("error", "unauthorized");
      return NextResponse.redirect(url);
    }

    if (user && supabase) {
      try {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role, is_blocked")
          .eq("id", user.id)
          .maybeSingle();

        if (!profile || profile.is_blocked || !["admin", "staff"].includes(profile.role)) {
          const url = request.nextUrl.clone();
          url.pathname = "/login";
          url.searchParams.set("error", "unauthorized");
          return NextResponse.redirect(url);
        }
      } catch {
        const url = request.nextUrl.clone();
        url.pathname = "/login";
        url.searchParams.set("error", "unauthorized");
        return NextResponse.redirect(url);
      }
    }
  }

  return supabaseResponse;
}
