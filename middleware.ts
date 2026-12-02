import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

// Run auth middleware only on protected and auth routes so public storefront pages respond immediately.
export const config = {
  matcher: [
    "/admin/:path*",
    "/account/:path*",
    "/checkout",
    "/login",
    "/signup",
    "/forgot-password",
    "/reset-password",
  ],
};
