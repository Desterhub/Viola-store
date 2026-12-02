import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ADMIN_SESSION_COOKIE, USER_SESSION_COOKIE } from "@/lib/auth/admin-session";

export async function POST() {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    // Ignore Supabase network errors during fallback logout
  }

  const response = NextResponse.json({ success: true });
  const clearOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };
  response.cookies.set(ADMIN_SESSION_COOKIE, "", clearOpts);
  response.cookies.set(USER_SESSION_COOKIE, "", clearOpts);

  return response;
}
