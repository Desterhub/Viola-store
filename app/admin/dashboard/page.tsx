import React from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { Package, ShoppingBag, Users, AlertCircle, MoreHorizontal } from "lucide-react";
import { StatCard } from "@/components/admin/StatCard";
import { SalesChart } from "@/components/admin/SalesChart";
import { StatusBadge } from "@/components/common/StatusBadge";
import { formatINR } from "@/lib/utils/currency";
import { createAdminClient } from "@/lib/supabase/admin";
import { getFallbackOrders } from "@/lib/auth/admin-session";
import {
  getFallbackOrdersList,
  mergeOrdersDeduplicated,
  type FallbackOrderRecord,
} from "@/lib/fallback/orders-store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AdminDashboardPage() {
  const supabase = createAdminClient();

  let stats: any = {
    total_sales: 0,
    total_sales_delta: 12,
    orders_count: 0,
    orders_delta: 8,
    customers_count: 0,
    customers_delta: 15,
    low_stock_count: 0,
    sales_chart: [],
  };

  let recentOrders: any[] = [];

  const cookieOrders = (await getFallbackOrders(cookies())) as FallbackOrderRecord[];
  const fallbackOrders = getFallbackOrdersList(cookieOrders);
  let dbOrders: FallbackOrderRecord[] = [];

  try {
    const queryPromise = Promise.all([
      supabase
        .from("orders")
        .select("id, order_number, email, total, status, placed_at, shipping_address")
        .order("placed_at", { ascending: false }),
      supabase.from("profiles").select("*", { count: "exact", head: true }),
      supabase.from("products").select("*", { count: "exact", head: true }).lte("stock_qty", 5),
    ]);

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Dashboard Supabase timeout")), 900)
    );

    const [ordersRes, profilesRes, lowStockRes] = await Promise.race([
      queryPromise,
      timeoutPromise,
    ]);

    if (Array.isArray(ordersRes.data)) {
      dbOrders = ordersRes.data as FallbackOrderRecord[];
    }
    if (profilesRes.count !== null) {
      stats.customers_count = profilesRes.count;
    }
    if (lowStockRes.count !== null) {
      stats.low_stock_count = lowStockRes.count;
    }
  } catch (err) {
    console.error("Dashboard data load error:", err);
  }

  const mergedOrders = mergeOrdersDeduplicated(dbOrders, fallbackOrders);
  if (mergedOrders.length > 0) {
    stats.orders_count = mergedOrders.length;
    stats.total_sales = mergedOrders.reduce((sum: number, o: any) => sum + (Number(o.total) || 0), 0);
    recentOrders = mergedOrders.slice(0, 8);

    const dailyMap: { [k: string]: number } = {};
    mergedOrders.forEach((o) => {
      const d = o.placed_at
        ? new Date(o.placed_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })
        : "Today";
      dailyMap[d] = (dailyMap[d] || 0) + (Number(o.total) || 0);
    });

    stats.sales_chart = Object.entries(dailyMap).map(([date, amount]) => ({
      date,
      amount,
    }));
  }

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div>
        <h1 className="text-xl font-medium text-[#181614]">Dashboard</h1>
        <p className="text-xs text-[#736E67]">
          Live store overview, sales performance, and recent customer orders.
        </p>
      </div>

      {/* 4.1 Four Metric Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Sales"
          value={formatINR(stats.total_sales || 0)}
          delta={Number(stats.total_sales_delta || 0)}
          deltaLabel="from last month"
          icon={<ShoppingBag className="w-4 h-4 text-[#181614]" strokeWidth={1.5} />}
        />
        <StatCard
          title="Orders"
          value={String(stats.orders_count || 0)}
          delta={Number(stats.orders_delta || 0)}
          deltaLabel="from last month"
          icon={<Package className="w-4 h-4 text-[#181614]" strokeWidth={1.5} />}
        />
        <StatCard
          title="Customers"
          value={String(stats.customers_count || 0)}
          delta={Number(stats.customers_delta || 0)}
          deltaLabel="from last month"
          icon={<Users className="w-4 h-4 text-[#181614]" strokeWidth={1.5} />}
        />
        <StatCard
          title="Low Stock"
          value={String(stats.low_stock_count || 0)}
          isAlert={stats.low_stock_count > 0}
          alertText="Items need restocking"
          icon={<AlertCircle className="w-4 h-4 text-[#DC2626]" strokeWidth={1.5} />}
        />
      </div>

      {/* 4.1 Sales Chart - 30 Days */}
      <SalesChart initialData={stats.sales_chart || []} />

      {/* 4.1 Recent Orders Table */}
      <div className="bg-white rounded-3xl p-6 border border-[#EBE5DB] space-y-4 shadow-subtle">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[#181614]">Recent Orders</h2>
            <span className="text-[11px] bg-[#FAF6F0] text-[#581825] px-2 py-0.5 rounded-full font-medium">
              {recentOrders.length} Recent
            </span>
          </div>
          <Link
            href="/admin/orders"
            className="text-xs font-medium text-[#181614] hover:text-[#C9A227] transition-colors"
          >
            View All →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EBE5DB] text-[#736E67] font-normal">
                <th className="pb-3 font-medium">Order ID</th>
                <th className="pb-3 font-medium">Customer</th>
                <th className="pb-3 font-medium">Amount</th>
                <th className="pb-3 font-medium">Date</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F9F7F3]">
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#736E67]">
                    No orders recorded yet.
                  </td>
                </tr>
              ) : (
                recentOrders.map((order) => {
                  const customerName =
                    (order.shipping_address as any)?.name ||
                    order.email ||
                    "Customer";
                  const dateStr = order.placed_at
                    ? new Date(order.placed_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })
                    : "Today";

                  return (
                    <tr key={order.id} className="hover:bg-[#FAF6F0]/50 transition-colors">
                      <td className="py-3.5 font-semibold text-[#181614]">
                        #{order.order_number}
                      </td>
                      <td className="py-3.5 text-[#181614] font-medium">{customerName}</td>
                      <td className="py-3.5 font-semibold text-[#181614]">
                        {formatINR(order.total)}
                      </td>
                      <td className="py-3.5 text-[#736E67]">{dateStr}</td>
                      <td className="py-3.5">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="py-3.5 text-right">
                        <Link
                          href={`/admin/orders`}
                          className="px-3 py-1 bg-[#181614] text-white hover:bg-black rounded-full text-[11px] font-medium inline-block transition-colors"
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
