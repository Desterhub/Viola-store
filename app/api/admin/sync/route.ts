import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseCircuitOpen, withTimeout } from "@/lib/supabase/fetch";
import {
  getFallbackOrdersList,
  type FallbackOrderRecord,
} from "@/lib/fallback/orders-store";
import { buildMergedCustomersDirectory } from "@/lib/fallback/customers-store";
import { loadStaticDemoCatalog } from "@/lib/catalog/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    let dbConnected = false;
    let dbStatus = "Live Supabase database not configured or unreachable";
    let dbOrders: FallbackOrderRecord[] = [];
    let dbProfiles: any[] = [];
    let dbLowStockCount: number | null = null;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    if (supabaseUrl && !supabaseUrl.includes("placeholder") && !isSupabaseCircuitOpen()) {
      try {
        const adminClient = createAdminClient();
        const [ordersRes, profilesRes, lowStockRes, usersRes] = await withTimeout(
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
            adminClient.auth.admin.listUsers({ page: 1, perPage: 200 }),
          ]),
          3500,
          "Admin unified sync timeout"
        );

        const emailById = new Map<string, string>();
        for (const u of usersRes?.data?.users || []) {
          if (u.id && u.email) emailById.set(u.id, u.email);
        }

        if (!ordersRes.error && Array.isArray(ordersRes.data)) {
          dbConnected = true;
          dbStatus = "Connected to shared Supabase database";
          dbOrders = ordersRes.data as FallbackOrderRecord[];
        }
        if (!profilesRes.error && Array.isArray(profilesRes.data)) {
          dbProfiles = profilesRes.data.map((p: any) => ({
            ...p,
            email: emailById.get(p.id) || null,
          }));
        }
        if (lowStockRes.count !== null) {
          dbLowStockCount = lowStockRes.count;
        }
      } catch (err: any) {
        dbStatus = `Supabase unreachable (${err?.message || "network error"})`;
      }
    }

    // Never merge per-browser cookies in Admin endpoints; when DB is connected it is 100% authoritative.
    const orders = dbConnected ? dbOrders : getFallbackOrdersList();
    const customers = buildMergedCustomersDirectory({
      dbProfiles,
      cookieAccounts: [],
      orders,
      includeFallback: !dbConnected,
    });

    const lowStockCount =
      dbLowStockCount !== null
        ? dbLowStockCount
        : loadStaticDemoCatalog().filter(
            (p) => Number(p.stock_qty ?? 10) <= Number(p.low_stock_threshold ?? 5)
          ).length;

    return NextResponse.json(
      {
        orders,
        customers,
        lowStockCount,
        dbConnected,
        dbStatus,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to sync admin data" },
      { status: 500 }
    );
  }
}
