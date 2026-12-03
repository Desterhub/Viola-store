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

function belongsStrictlyToUser(
  order: { user_id?: string | null; email?: string | null },
  userId: string,
  userEmail: string | null
): boolean {
  const orderEmail = (order.email || "").trim().toLowerCase();

  // If the order specifies an email AND the signed-in user has an email, they MUST match.
  // This prevents two accounts sharing a phone number or stale user_id from ever leaking orders.
  if (userEmail && orderEmail && orderEmail !== userEmail) {
    return false;
  }

  // If the order is already owned by a specific user ID, it must match the current user (unless guest null).
  if (order.user_id && order.user_id !== userId) {
    return false;
  }

  return Boolean(
    (userEmail && orderEmail === userEmail) ||
      (order.user_id && order.user_id === userId)
  );
}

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

    const userEmail = (user.email || "").trim().toLowerCase() || null;

    const cookieOrders = (await getFallbackOrders(req.cookies)) as FallbackOrderRecord[];
    const fallbackOrders = getFallbackOrdersList(cookieOrders);
    const matchingFallback = fallbackOrders.filter((o) =>
      belongsStrictlyToUser(o, user!.id, userEmail)
    );

    // Automatically push any surviving fallback orders belonging to THIS user into live Supabase
    if (matchingFallback.length > 0) {
      await syncFallbackOrdersToSupabase(matchingFallback).catch(() => {});
    }

    const adminClient = createAdminClient();
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const isUuid = uuidRegex.test(user.id);

    let query = adminClient
      .from("orders")
      .select("*, order_items(*)")
      .order("placed_at", { ascending: false });

    if (isUuid && userEmail) {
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

    // Strict ownership enforcement: never return orders whose email or user_id belongs to someone else
    const scopedOrders = (orders || []).filter((o) =>
      belongsStrictlyToUser(o, user!.id, userEmail)
    );

    // Only attach user_id to genuinely unlinked guest orders (user_id === null) whose email matches exactly
    if (isUuid && userEmail && scopedOrders.length > 0) {
      const guestUnlinked = scopedOrders.filter(
        (o) => !o.user_id && (o.email || "").trim().toLowerCase() === userEmail
      );
      for (const o of guestUnlinked) {
        await adminClient
          .from("orders")
          .update({ user_id: user.id })
          .eq("id", o.id)
          .is("user_id", null);
      }
    }

    return NextResponse.json(
      { orders: scopedOrders },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err: any) {
    console.error("Account orders route error:", err);
    return NextResponse.json({ error: err.message || "Failed to load orders" }, { status: 500 });
  }
}
