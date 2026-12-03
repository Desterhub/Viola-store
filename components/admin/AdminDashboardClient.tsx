"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  Package,
  ShoppingBag,
  Users,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { StatCard } from "@/components/admin/StatCard";
import { SalesChart } from "@/components/admin/SalesChart";
import { StatusBadge } from "@/components/common/StatusBadge";
import { formatINR } from "@/lib/utils/currency";
import { useAdminStore } from "@/hooks/useAdminStore";

interface DashboardStats {
  total_sales: number;
  total_sales_delta: number;
  orders_count: number;
  orders_delta: number;
  customers_count: number;
  customers_delta: number;
  low_stock_count: number;
  sales_chart: Array<{ date: string; amount: number }>;
}

interface AdminDashboardClientProps {
  initialStats: DashboardStats;
  initialRecentOrders: any[];
}

export function AdminDashboardClient({
  initialStats,
  initialRecentOrders,
}: AdminDashboardClientProps) {
  const storeOrders = useAdminStore((s) => s.orders);
  const storeCustomers = useAdminStore((s) => s.customers);
  const storeLowStockCount = useAdminStore((s) => s.lowStockCount);
  const hasHydratedOrders = useAdminStore((s) => s.hasHydratedOrders);
  const syncFromServer = useAdminStore((s) => s.syncFromServer);
  const recordPlacedOrder = useAdminStore((s) => s.recordPlacedOrder);
  const [syncing, setSyncing] = useState(false);

  // Merge any SSR-provided orders into the shared store immediately
  useEffect(() => {
    if (Array.isArray(initialRecentOrders) && initialRecentOrders.length > 0) {
      initialRecentOrders.forEach((o) => {
        if (o && (o.id || o.order_number)) {
          recordPlacedOrder(o);
        }
      });
    }
  }, [initialRecentOrders, recordPlacedOrder]);

  useEffect(() => {
    syncFromServer();

    const handleFocus = () => {
      syncFromServer();
    };
    window.addEventListener("focus", handleFocus);

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        syncFromServer(true);
      }
    }, 15000);

    return () => {
      window.removeEventListener("focus", handleFocus);
      clearInterval(interval);
    };
  }, [syncFromServer]);

  const activeOrders = useMemo(() => {
    if (storeOrders.length > 0 || hasHydratedOrders) return storeOrders;
    return initialRecentOrders;
  }, [storeOrders, hasHydratedOrders, initialRecentOrders]);

  const computed = useMemo(() => {
    const useLive = activeOrders.length > 0 || hasHydratedOrders;
    const totalSales = useLive
      ? activeOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0)
      : initialStats.total_sales;
    const ordersCount = useLive ? activeOrders.length : initialStats.orders_count;
    const customersCount =
      storeCustomers.length > 0 ? storeCustomers.length : initialStats.customers_count;
    const lowStockCount = storeLowStockCount || initialStats.low_stock_count;

    // Sort chronologically ascending (oldest left -> newest right: Jan..Nov..Dec)
    const chronologicalOrders = [...activeOrders]
      .filter((o) => (o.status || "").toLowerCase() !== "cancelled")
      .sort((a, b) => {
        const ta = a.placed_at ? new Date(a.placed_at).getTime() : 0;
        const tb = b.placed_at ? new Date(b.placed_at).getTime() : 0;
        return ta - tb;
      });

    const dailyMap = new Map<string, { date: string; amount: number; timestamp: number }>();
    chronologicalOrders.forEach((o) => {
      const ts = o.placed_at ? new Date(o.placed_at).getTime() : Date.now();
      const d = o.placed_at
        ? new Date(o.placed_at).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          })
        : "Today";
      const prev = dailyMap.get(d);
      if (prev) {
        prev.amount += Number(o.total) || 0;
        prev.timestamp = Math.min(prev.timestamp, ts);
      } else {
        dailyMap.set(d, {
          date: d,
          amount: Number(o.total) || 0,
          timestamp: ts,
        });
      }
    });

    const chart =
      dailyMap.size > 0
        ? Array.from(dailyMap.values()).sort((a, b) => a.timestamp - b.timestamp)
        : initialStats.sales_chart;

    return {
      total_sales: totalSales,
      orders_count: ordersCount,
      customers_count: customersCount,
      low_stock_count: lowStockCount,
      sales_chart: chart,
      recentOrders: activeOrders.slice(0, 8),
    };
  }, [
    activeOrders,
    hasHydratedOrders,
    storeCustomers.length,
    storeLowStockCount,
    initialStats,
  ]);

  const handleManualSync = async () => {
    setSyncing(true);
    await syncFromServer(true);
    setSyncing(false);
  };

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-medium text-[#181614]">Dashboard</h1>
          <p className="text-xs text-[#736E67]">
            Live store overview, sales performance, and recent customer orders.
          </p>
        </div>

        <button
          onClick={handleManualSync}
          disabled={syncing}
          className="self-start sm:self-auto h-9 px-4 bg-white border border-[#EBE5DB] rounded-full text-xs font-medium text-[#181614] hover:bg-[#FAF6F0] inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
          <span>{syncing ? "Syncing..." : "Refresh"}</span>
        </button>
      </div>

      {/* 4.1 Four Metric Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Sales"
          value={formatINR(computed.total_sales || 0)}
          delta={Number(initialStats.total_sales_delta || 0)}
          deltaLabel="from last month"
          icon={<ShoppingBag className="w-4 h-4 text-[#181614]" strokeWidth={1.5} />}
        />
        <Link href="/admin/orders" className="block transition-transform hover:-translate-y-0.5">
          <StatCard
            title="Orders"
            value={String(computed.orders_count || 0)}
            delta={Number(initialStats.orders_delta || 0)}
            deltaLabel="from last month"
            icon={<Package className="w-4 h-4 text-[#181614]" strokeWidth={1.5} />}
          />
        </Link>
        <Link href="/admin/customers" className="block transition-transform hover:-translate-y-0.5">
          <StatCard
            title="Customers"
            value={String(computed.customers_count || 0)}
            delta={Number(initialStats.customers_delta || 0)}
            deltaLabel="from last month"
            icon={<Users className="w-4 h-4 text-[#181614]" strokeWidth={1.5} />}
          />
        </Link>
        <Link href="/admin/inventory" className="block transition-transform hover:-translate-y-0.5">
          <StatCard
            title="Low Stock"
            value={String(computed.low_stock_count || 0)}
            isAlert={computed.low_stock_count > 0}
            alertText="Items need restocking"
            icon={<AlertCircle className="w-4 h-4 text-[#DC2626]" strokeWidth={1.5} />}
          />
        </Link>
      </div>

      {/* 4.1 Sales Chart - 30 Days */}
      <SalesChart initialData={computed.sales_chart || []} />

      {/* 4.1 Recent Orders Table */}
      <div className="bg-white rounded-3xl p-6 border border-[#EBE5DB] space-y-4 shadow-subtle">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[#181614]">Recent Orders</h2>
            <span className="text-[11px] bg-[#FAF6F0] text-[#581825] px-2 py-0.5 rounded-full font-medium">
              {computed.recentOrders.length} Recent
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
              {computed.recentOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#736E67]">
                    No orders recorded yet.
                  </td>
                </tr>
              ) : (
                computed.recentOrders.map((order) => {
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
                      <td className="py-3.5 text-[#181614] font-medium">
                        <div>{customerName}</div>
                        {order.email && (
                          <div className="text-[11px] text-[#736E67] font-normal">
                            {order.email}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 font-semibold text-[#181614]">
                        {formatINR(order.total)}
                      </td>
                      <td className="py-3.5 text-[#736E67]">{dateStr}</td>
                      <td className="py-3.5">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="py-3.5 text-right">
                        <Link
                          href={`/admin/orders?q=${encodeURIComponent(String(order.order_number))}`}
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
