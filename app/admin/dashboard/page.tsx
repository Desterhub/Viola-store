import React from "react";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseCircuitOpen, withTimeout } from "@/lib/supabase/fetch";
import { getFallbackAccounts, getFallbackOrders } from "@/lib/auth/admin-session";
import {
  getFallbackOrdersList,
  mergeOrdersDeduplicated,
  type FallbackOrderRecord,
} from "@/lib/fallback/orders-store";
import { buildMergedCustomersDirectory } from "@/lib/fallback/customers-store";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AdminDashboardPage() {
  const supabase = createAdminClient();
  const cookieStore = cookies();

  const [cookieOrders, cookieAccounts] = await Promise.all([
    getFallbackOrders(cookieStore),
    getFallbackAccounts(cookieStore),
  ]);

  const fallbackOrders = getFallbackOrdersList(cookieOrders as FallbackOrderRecord[]);
  let dbOrders: FallbackOrderRecord[] = [];
  let dbProfiles: any[] = [];
  let lowStockCount = 0;

  if (!isSupabaseCircuitOpen()) {
    try {
      const [ordersRes, profilesRes, lowStockRes] = await withTimeout(
        Promise.all([
          supabase
            .from("orders")
            .select("id, user_id, order_number, email, phone, total, status, placed_at, shipping_address")
            .order("placed_at", { ascending: false }),
          supabase.from("profiles").select("id, full_name, phone, role, is_blocked, created_at"),
          supabase.from("products").select("*", { count: "exact", head: true }).lte("stock_qty", 5),
        ]),
        800,
        "Dashboard Supabase timeout"
      );

      if (Array.isArray(ordersRes.data)) {
        dbOrders = ordersRes.data as FallbackOrderRecord[];
      }
      if (Array.isArray(profilesRes.data)) {
        dbProfiles = profilesRes.data;
      }
      if (lowStockRes.count !== null) {
        lowStockCount = lowStockRes.count;
      }
    } catch {
      // Graceful fallback when Supabase is unreachable
    }
  }

  const mergedOrders = mergeOrdersDeduplicated(dbOrders, fallbackOrders);
  const mergedCustomers = buildMergedCustomersDirectory({
    dbProfiles,
    cookieAccounts,
    orders: mergedOrders,
  });

  const dailyMap: { [k: string]: number } = {};
  mergedOrders.forEach((o) => {
    const d = o.placed_at
      ? new Date(o.placed_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })
      : "Today";
    dailyMap[d] = (dailyMap[d] || 0) + (Number(o.total) || 0);
  });

  const stats = {
    total_sales: mergedOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0),
    total_sales_delta: 12,
    orders_count: mergedOrders.length,
    orders_delta: 8,
    customers_count: mergedCustomers.length,
    customers_delta: 15,
    low_stock_count: lowStockCount,
    sales_chart: Object.entries(dailyMap).map(([date, amount]) => ({ date, amount })),
  };

  return (
    <AdminDashboardClient
      initialStats={stats}
      initialRecentOrders={mergedOrders.slice(0, 8)}
    />
  );
}
