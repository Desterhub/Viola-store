import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAnyFallbackSession } from "@/lib/auth/admin-session";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function resolveCurrentUser(req: NextRequest) {
  let user: { id: string; email?: string | null; fullName?: string; phone?: string } | null = null;

  try {
    const supabase = await createClient();
    const {
      data: { user: sbUser },
    } = await supabase.auth.getUser();
    if (sbUser) {
      user = {
        id: sbUser.id,
        email: sbUser.email,
        fullName: (sbUser.user_metadata as any)?.full_name,
        phone: (sbUser.user_metadata as any)?.phone,
      };
    }
  } catch {
    // Check fallback session below
  }

  if (!user) {
    const fallback = await getAnyFallbackSession(req.cookies);
    if (fallback) {
      user = {
        id: fallback.sub,
        email: fallback.email,
        fullName: fallback.fullName,
        phone: fallback.phone,
      };
    }
  }

  return user;
}

export async function GET(req: NextRequest) {
  try {
    const user = await resolveCurrentUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
    }

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidRegex.test(user.id)) {
      try {
        const adminClient = createAdminClient();
        const { data: profile } = await adminClient
          .from("profiles")
          .select("full_name, phone")
          .eq("id", user.id)
          .maybeSingle();

        return NextResponse.json({
          email: user.email || "",
          full_name: profile?.full_name || user.fullName || "",
          phone: profile?.phone || user.phone || "",
        });
      } catch {
        // Fallback to session metadata below
      }
    }

    return NextResponse.json({
      email: user.email || "",
      full_name: user.fullName || "",
      phone: user.phone || "",
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to load profile" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await resolveCurrentUser(req);
    if (!user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const body = await req.json();
    const fullName = String(body.full_name || "").trim();
    const phone = String(body.phone || "").trim();

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidRegex.test(user.id)) {
      const adminClient = createAdminClient();
      const { error } = await adminClient
        .from("profiles")
        .upsert(
          {
            id: user.id,
            full_name: fullName,
            phone,
          },
          { onConflict: "id" }
        );
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    }

    return NextResponse.json({
      success: true,
      full_name: fullName,
      phone,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to update profile" }, { status: 500 });
  }
}
