import { NextRequest, NextResponse } from "next/server";
import { getFallbackOrders } from "@/lib/auth/admin-session";
import {
  getFallbackOrdersList,
  mergeOrdersDeduplicated,
  type FallbackOrderRecord,
} from "@/lib/fallback/orders-store";
import { syncFallbackOrdersToSupabase } from "@/lib/fallback/sync-to-supabase";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const cookieOrders = (await getFallbackOrders(req.cookies)) as FallbackOrderRecord[];
    const serverFallbackOrders = getFallbackOrdersList();
    const candidates = mergeOrdersDeduplicated(cookieOrders, serverFallbackOrders);

    const result = await syncFallbackOrdersToSupabase(candidates);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to recover fallback orders" },
      { status: 500 }
    );
  }
}
