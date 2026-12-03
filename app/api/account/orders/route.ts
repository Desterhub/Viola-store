import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getAnyFallbackSession,
  getFallbackOrders,
  isSupabaseReachabilityError,
} from "@/lib/auth/admin-session";
import { getFallbackOrdersList, type FallbackOrderRecord } from "@/lib/fallback/orders-store";
import { syncFallbackOrdersToSupabase } from "@/lib/fallback/sync-to-supabase";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    let user: { id: string; email?: string | null } | null = null;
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
      user = { id: fallbackSession.sub, email: fallbackSession.email };
    }

    if (!user) {
      return NextResponse.json({ orders: [], message: "Unauthenticated" }, { status: 401 });
    }

    const cookieOrders = (await getFallbackOrders(req.cookies)) as FallbackOrderRecord[];
    const fallbackOrders = getFallbackOrdersList(cookieOrders);
    const matchingFallback = fallbackOrders.filter(
      (o) =>
        o.user_id === user?.id ||
        (user?.email && o.email?.toLowerCase() === user.email.toLowerCase())
    );

    // Automatically push any surviving fallback orders from this browser/container into live Supabase
    if (matchingFallback.length > 0) {
      await syncFallbackOrdersToSupabase(matchingFallback).catch(() => {});
    }

    const adminClient = createAdminClient();
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const isUuid = uuidRegex.test(user.id);

    let userPhone = "";
    if (isUuid) {
      const { data: profile, error: profileError } = await adminClient
        .from("profiles")
        .select("phone")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError && isSupabaseReachabilityError(profileError)) {
        return NextResponse.json({ orders: matchingFallback });
      }
      userPhone = profile?.phone || "";
    }

    const userEmail = user.email?.toLowerCase();

    let query = adminClient
      .from("orders")
      .select("*, order_items(*)")
      .order("placed_at", { ascending: false });

    if (isUuid && userEmail && userPhone) {
      query = query.or(`user_id.eq.${user.id},email.ilike.${userEmail},phone.eq.${userPhone}`);
    } else if (isUuid && userEmail) {
      query = query.or(`user_id.eq.${user.id},email.ilike.${userEmail}`);
    } else if (userEmail) {
      query = query.ilike("email", userEmail);
    } else if (isUuid) {
      query = query.eq("user_id", user.id);
    } else {
      return NextResponse.json({ orders: matchingFallback });
    }

    const { data: orders, error } = await query;

    if (error) {
      if (isSupabaseReachabilityError(error)) {
        return NextResponse.json({ orders: matchingFallback });
      }
      console.error("Error fetching account orders:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (isUuid && orders && orders.length > 0) {
      const unlinked = orders.filter((o) => !o.user_id || o.user_id !== user.id);
      if (unlinked.length > 0) {
        for (const o of unlinked) {
          await adminClient.from("orders").update({ user_id: user.id }).eq("id", o.id);
        }
      }
    }

    return NextResponse.json({ orders: orders || [] });
  } catch (err: any) {
    console.error("Account orders route error:", err);
    return NextResponse.json({ error: err.message || "Failed to load orders" }, { status: 500 });
  }
}
