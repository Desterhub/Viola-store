import { NextRequest, NextResponse } from "next/server";
import { getAnyFallbackSession } from "@/lib/auth/admin-session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const session = await getAnyFallbackSession(request.cookies);

  if (!session) {
    return NextResponse.json({ authenticated: false, user: null, profile: null });
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      id: session.sub,
      email: session.email,
      user_metadata: {
        full_name: session.fullName,
        username: session.username,
        phone: session.phone || "",
      },
    },
    profile: {
      full_name: session.fullName,
      phone: session.phone || null,
      role: session.role,
    },
  });
}
