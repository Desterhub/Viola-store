import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

// Only run middleware on protected areas; auth pages (/login, /signup) bypass Edge Middleware completely.
export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/account/:path*",
    "/checkout",
  ],
};
