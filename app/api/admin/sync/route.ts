import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseCircuitOpen, withTimeout } from "@/lib/supabase/fetch";
import { getFallbackAccounts, getFallbackOrders } from "@/lib/auth/admin-session";
import {
  getFallbackOrdersList,
  mergeOrdersDeduplicated,
  type FallbackOrderRecord,
} from "@/lib/fallback/orders-store";
import { buildMergedCustomersDirectory } from "@/lib/fallback/customers-store";
import { loadStaticDemoCatalog } from "@/lib/catalog/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const [cookieOrders, cookieAccounts] = await Promise.all([
      getFallbackOrders(req.cookies),
      getFallbackAccounts(req.cookies),
    ]);

    const fallbackOrders = getFallbackOrdersList(cookieOrders as FallbackOrderRecord[]);
    let dbOrders: FallbackOrderRecord[] = [];
    let dbProfiles: any[] = [];
    let dbLowStockCount: number | null = null;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    if (supabaseUrl && !supabaseUrl.includes("placeholder") && !isSupabaseCircuitOpen()) {
      try {
        const adminClient = createAdminClient();
        const [ordersRes, profilesRes, lowStockRes] = await withTimeout(
          Promise.all([
            adminClient
              .from("orders")
              .select("*, order_items(*)")
              .order("placed_at", { ascending: false }),
            adminClient
              .from("profiles")
              .select("id, full_name, phone, role, is_blocked, created_at"),
            adminClient
              .from("products")
              .select("*", { count: "exact", head: true })
              .lte("stock_qty", 5),
          ]),
          450,
          "Admin unified sync timeout"
        );

        if (!ordersRes.error && Array.isArray(ordersRes.data)) {
          dbOrders = ordersRes.data as FallbackOrderRecord[];
        }
        if (!profilesRes.error && Array.isArray(profilesRes.data)) {
          dbProfiles = profilesRes.data;
        }
        if (lowStockRes.count !== null) {
          dbLowStockCount = lowStockRes.count;
        }
      } catch {
        // Fallback immediately when Supabase is unreachable/slow
      }
    }

    const orders = mergeOrdersDeduplicated(dbOrders, fallbackOrders);
    const customers = buildMergedCustomersDirectory({
      dbProfiles,
      cookieAccounts,
      orders,
    });

    const lowStockCount =
      dbLowStockCount !== null
        ? dbLowStockCount
        : loadStaticDemoCatalog().filter(
            (p) => Number(p.stock_qty ?? 10) <= Number(p.low_stock_threshold ?? 5)
          ).length;

    return NextResponse.json({
      orders,
      customers,
      lowStockCount,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to sync admin data" },
      { status: 500 }
    );
  }
}
