import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  ADMIN_SESSION_TTL_SECONDS,
  FALLBACK_ADDRESSES_COOKIE,
  getAnyFallbackSession,
  getFallbackAddresses,
  isSupabaseReachabilityError,
  signDataToken,
} from "@/lib/auth/admin-session";

async function resolveAuthenticatedUser(req: NextRequest) {
  let user: { id: string } | null = null;
  try {
    const supabase = await createClient();
    const {
      data: { user: supabaseUser },
    } = await supabase.auth.getUser();
    user = supabaseUser ?? null;
  } catch {
    user = null;
  }
  const fallbackSession = await getAnyFallbackSession(req.cookies);
  if (!user && fallbackSession) {
    user = { id: fallbackSession.sub };
  }
  return { user, isFallbackUser: Boolean(!user ? false : fallbackSession && user.id === fallbackSession.sub) };
}

export async function GET(req: NextRequest) {
  try {
    const { user, isFallbackUser } = await resolveAuthenticatedUser(req);

    if (!user) {
      return NextResponse.json({ addresses: [], message: "Unauthenticated" }, { status: 401 });
    }

    const fallbackAddresses = (await getFallbackAddresses(req.cookies)).filter(
      (a) => a.user_id === user.id
    );

    if (isFallbackUser) {
      return NextResponse.json({ addresses: fallbackAddresses });
    }

    const adminClient = createAdminClient();
    const { data: addresses, error } = await adminClient
      .from("addresses")
      .select("*")
      .eq("user_id", user.id)
      .order("is_default", { ascending: false });

    if (error) {
      if (isSupabaseReachabilityError(error)) {
        return NextResponse.json({ addresses: fallbackAddresses });
      }
      console.error("Error fetching user addresses:", error);
      return NextResponse.json({ addresses: [], error: error.message }, { status: 500 });
    }

    return NextResponse.json({ addresses: addresses || [] });
  } catch (err: any) {
    console.error("Addresses route error:", err);
    return NextResponse.json({ addresses: [], error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { user, isFallbackUser } = await resolveAuthenticatedUser(req);

    if (!user) {
      return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
    }

    const body = await req.json();
    const { name, phone, line1, line2, city, state, pincode, is_default } = body;

    if (!name || !phone || !line1 || !pincode) {
      return NextResponse.json({ error: "Missing required address fields" }, { status: 400 });
    }

    const saveFallbackAddress = async () => {
      const existing = await getFallbackAddresses(req.cookies);
      const updatedExisting = is_default
        ? existing.map((a) => (a.user_id === user.id ? { ...a, is_default: false } : a))
        : existing;

      const newAddress = {
        id: `addr-${Date.now()}`,
        user_id: user.id,
        name,
        phone,
        line1,
        line2: line2 || null,
        city: city || "Mumbai",
        state: state || "Maharashtra",
        pincode,
        is_default: Boolean(is_default),
      };

      const nextList = [newAddress, ...updatedExisting].slice(0, 5);
      const token = await signDataToken(nextList);
      const response = NextResponse.json({ address: newAddress });
      response.cookies.set(FALLBACK_ADDRESSES_COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: ADMIN_SESSION_TTL_SECONDS,
      });
      return response;
    };

    if (isFallbackUser) {
      return await saveFallbackAddress();
    }

    const adminClient = createAdminClient();

    if (is_default) {
      await adminClient.from("addresses").update({ is_default: false }).eq("user_id", user.id);
    }

    const { data: newAddress, error } = await adminClient
      .from("addresses")
      .insert({
        user_id: user.id,
        name,
        phone,
        line1,
        line2: line2 || null,
        city: city || "Mumbai",
        state: state || "Maharashtra",
        pincode,
        is_default: Boolean(is_default),
      })
      .select()
      .single();

    if (error) {
      if (isSupabaseReachabilityError(error)) {
        return await saveFallbackAddress();
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ address: newAddress });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
