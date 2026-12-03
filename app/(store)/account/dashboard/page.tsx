"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  IndianRupee,
  Package,
  Truck,
  Heart,
  TrendingUp,
  ArrowRight,
  MapPin,
  User,
  ShoppingBag,
  Clock,
} from "lucide-react";
import { formatINR } from "@/lib/utils/currency";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useWishlist } from "@/hooks/useWishlist";
import { useCart } from "@/hooks/useCart";

interface CustomerOrderItem {
  id: string;
  name_snapshot: string;
  unit_price: number;
  qty: number;
  variant_label?: string;
}

interface CustomerOrder {
  id: string;
  order_number: number;
  placed_at: string;
  status: string;
  subtotal?: number;
  tax?: number;
  total: number;
  payment_method?: string;
  order_items?: CustomerOrderItem[];
}

export default function CustomerDashboardPage() {
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [userName, setUserName] = useState<string>("");
  const [userEmail, setUserEmail] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [chartRange, setChartRange] = useState<"all" | "30" | "90" | "monthly">("all");
  const wishlistIds = useWishlist((s) => s.productIds);
  const cartItems = useCart((s) => s.items);

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      try {
        const [profileRes, ordersRes] = await Promise.all([
          fetch("/api/account/profile", { cache: "no-store" }),
          fetch("/api/account/orders", { cache: "no-store" }),
        ]);

        if (profileRes.ok && active) {
          const p = await profileRes.json();
          const firstName = (p.full_name || p.email?.split("@")[0] || "").split(" ")[0];
          setUserName(firstName);
          setUserEmail(p.email || "");
        }

        if (ordersRes.ok && active) {
          const o = await ordersRes.json();
          setOrders(Array.isArray(o.orders) ? o.orders : []);
        }
      } catch {
        // Ignore network errors cleanly
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const validOrders = orders.filter((o) => (o.status || "").toLowerCase() !== "cancelled");
    const totalExpenditure = validOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const totalTaxPaid = validOrders.reduce(
      (sum, o) => sum + (Number(o.tax) || Math.round(((Number(o.total) || 0) * 18) / 118)),
      0
    );
    const avgOrderValue =
      validOrders.length > 0 ? Math.round(totalExpenditure / validOrders.length) : 0;

    const deliveredCount = orders.filter((o) => (o.status || "").toLowerCase() === "delivered").length;
    const activeCount = orders.filter((o) => {
      const s = (o.status || "").toLowerCase();
      return s !== "delivered" && s !== "cancelled" && s !== "returned" && s !== "refunded";
    }).length;
    const cancelledCount = orders.filter((o) => (o.status || "").toLowerCase() === "cancelled").length;

    const totalItemsCount = validOrders.reduce(
      (sum, o) =>
        sum +
        (o.order_items || []).reduce((itemSum, it) => itemSum + (Number(it.qty) || 1), 0),
      0
    );

    // Chronological expenditure chart (strictly oldest left -> newest right: Jan..Nov..Dec)
    const sortedAsc = [...validOrders].sort((a, b) => {
      const ta = a.placed_at ? new Date(a.placed_at).getTime() : 0;
      const tb = b.placed_at ? new Date(b.placed_at).getTime() : 0;
      return ta - tb;
    });

    const filteredForChart = (() => {
      if (chartRange === "30" || chartRange === "90") {
        const days = Number(chartRange);
        const latestTs = Math.max(
          ...sortedAsc.map((o) => (o.placed_at ? new Date(o.placed_at).getTime() : 0)),
          0
        );
        const cutoff = latestTs - days * 24 * 60 * 60 * 1000;
        const sub = sortedAsc.filter(
          (o) => !o.placed_at || new Date(o.placed_at).getTime() >= cutoff
        );
        return sub.length > 0 ? sub : sortedAsc;
      }
      return sortedAsc;
    })();

    const chartMap = new Map<string, { date: string; amount: number; timestamp: number }>();
    for (const o of filteredForChart) {
      const dt = o.placed_at ? new Date(o.placed_at) : null;
      const ts = dt ? dt.getTime() : 0;
      const key =
        chartRange === "monthly" && dt
          ? `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`
          : dt
          ? dt.toLocaleDateString("en-US", { month: "short", day: "numeric" })
          : `#${o.order_number}`;
      const label =
        chartRange === "monthly" && dt
          ? dt.toLocaleDateString("en-US", { month: "short" })
          : key;
      const orderTs =
        chartRange === "monthly" && dt
          ? new Date(dt.getFullYear(), dt.getMonth(), 1).getTime()
          : ts;

      const prev = chartMap.get(key);
      if (prev) {
        prev.amount += Number(o.total) || 0;
      } else {
        chartMap.set(key, {
          date: label,
          amount: Number(o.total) || 0,
          timestamp: orderTs,
        });
      }
    }

    const chartData = Array.from(chartMap.values()).sort(
      (a, b) => a.timestamp - b.timestamp
    );

    return {
      totalExpenditure,
      totalTaxPaid,
      avgOrderValue,
      totalOrders: orders.length,
      deliveredCount,
      activeCount,
      cancelledCount,
      totalItemsCount,
      chartData,
    };
  }, [orders, chartRange]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-medium text-[#111111]">
            {userName ? `Welcome back, ${userName}` : "My Dashboard"}
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
            Track your audio expenditure, order timeline, and account essentials
            {userEmail ? ` (${userEmail})` : ""}.
          </p>
        </div>
        <Link
          href="/shop"
          className="self-start sm:self-auto px-5 py-2.5 bg-[#111111] text-white rounded-full text-xs font-medium inline-flex items-center gap-2 hover:bg-[#222222] transition-colors"
        >
          <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Explore Gear</span>
        </Link>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-[#E5E7EB]">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-[#6B7280]">Total Expenditure</span>
            <div className="w-8 h-8 rounded-full bg-[#F3F4F6] flex items-center justify-center">
              <IndianRupee className="w-4 h-4 text-[#111111]" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-xl font-semibold text-[#111111]">
            {loading ? "—" : formatINR(stats.totalExpenditure)}
          </p>
          <p className="text-[11px] text-[#6B7280] mt-1">
            Incl. {formatINR(stats.totalTaxPaid)} GST across valid orders
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#E5E7EB]">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-[#6B7280]">Orders Placed</span>
            <div className="w-8 h-8 rounded-full bg-[#F3F4F6] flex items-center justify-center">
              <Package className="w-4 h-4 text-[#111111]" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-xl font-semibold text-[#111111]">
            {loading ? "—" : stats.totalOrders}
          </p>
          <p className="text-[11px] text-[#6B7280] mt-1">
            {stats.deliveredCount} delivered • {stats.activeCount} active
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#E5E7EB]">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-[#6B7280]">Avg. Order Value</span>
            <div className="w-8 h-8 rounded-full bg-[#F3F4F6] flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-[#C9A227]" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-xl font-semibold text-[#111111]">
            {loading ? "—" : formatINR(stats.avgOrderValue)}
          </p>
          <p className="text-[11px] text-[#6B7280] mt-1">
            {stats.totalItemsCount} total audio component{stats.totalItemsCount === 1 ? "" : "s"}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#E5E7EB]">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-[#6B7280]">Saved &amp; Cart</span>
            <div className="w-8 h-8 rounded-full bg-[#F3F4F6] flex items-center justify-center">
              <Heart className="w-4 h-4 text-[#111111]" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-xl font-semibold text-[#111111]">
            {wishlistIds.length} Wishlisted
          </p>
          <p className="text-[11px] text-[#6B7280] mt-1">
            {cartItems.length} item{cartItems.length === 1 ? "" : "s"} currently in cart
          </p>
        </div>
      </div>

      {/* Expenditure Chart + Order Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-[#E5E7EB]">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-medium text-[#111111]">Order Expenditure Timeline</h2>
              <p className="text-xs text-[#6B7280]">
                Chronological view of your audio investments (left to right)
              </p>
            </div>
            <div className="flex items-center gap-3">
              <select
                value={chartRange}
                onChange={(e) =>
                  setChartRange(e.target.value as "all" | "30" | "90" | "monthly")
                }
                aria-label="Select expenditure timeframe"
                className="text-xs font-medium text-[#111111] bg-[#F3F4F6] border-0 rounded-full px-3 py-1.5 focus:ring-1 focus:ring-[#111111] focus:outline-none cursor-pointer"
              >
                <option value="all">All Orders</option>
                <option value="30">Last 30 Days</option>
                <option value="90">Last 90 Days</option>
                <option value="monthly">Monthly (Jan – Dec)</option>
              </select>
              <Link
                href="/account/orders"
                className="text-xs font-medium text-[#111111] hover:text-[#C9A227] inline-flex items-center gap-1"
              >
                <span>All Orders</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {stats.chartData.length === 0 ? (
            <div className="h-56 rounded-2xl bg-[#F3F4F6] flex flex-col items-center justify-center text-center p-6">
              <Package className="w-7 h-7 text-[#6B7280] mb-2" strokeWidth={1.25} />
              <p className="text-xs font-medium text-[#111111]">No expenditure history yet</p>
              <p className="text-[11px] text-[#6B7280] mt-1">
                Place your first order to visualize your audio setup spend here.
              </p>
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="customerSpendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#111111" stopOpacity={0.14} />
                      <stop offset="95%" stopColor="#111111" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: "#6B7280" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#6B7280" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                  />
                  <Tooltip
                    formatter={(val: any) => [formatINR(Number(val) || 0), "Spend"]}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #E5E7EB",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="#111111"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#customerSpendGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Status Summary & Quick Account Links */}
        <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] flex flex-col justify-between space-y-5">
          <div>
            <h2 className="text-sm font-medium text-[#111111]">Order Fulfillment Summary</h2>
            <p className="text-xs text-[#6B7280] mb-4">Quick breakdown of your shipments</p>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#F3F4F6]">
                <span className="inline-flex items-center gap-2 text-[#111111]">
                  <Truck className="w-4 h-4 text-[#1D4ED8]" strokeWidth={1.5} />
                  Active / In Progress
                </span>
                <span className="font-semibold text-[#111111]">{stats.activeCount}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#F3F4F6]">
                <span className="inline-flex items-center gap-2 text-[#111111]">
                  <Package className="w-4 h-4 text-[#15803D]" strokeWidth={1.5} />
                  Delivered
                </span>
                <span className="font-semibold text-[#111111]">{stats.deliveredCount}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#F3F4F6]">
                <span className="inline-flex items-center gap-2 text-[#111111]">
                  <Clock className="w-4 h-4 text-[#6B7280]" strokeWidth={1.5} />
                  Cancelled
                </span>
                <span className="font-semibold text-[#111111]">{stats.cancelledCount}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E5E7EB] grid grid-cols-2 gap-2 text-xs">
            <Link
              href="/account/profile"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F9FAFB] hover:bg-[#F3F4F6] text-[#111111] font-medium transition-colors"
            >
              <User className="w-3.5 h-3.5 text-[#C9A227]" />
              <span>Edit Profile</span>
            </Link>
            <Link
              href="/account/addresses"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F9FAFB] hover:bg-[#F3F4F6] text-[#111111] font-medium transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-[#C9A227]" />
              <span>Addresses</span>
            </Link>
            <Link
              href="/account/wishlist"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F9FAFB] hover:bg-[#F3F4F6] text-[#111111] font-medium transition-colors"
            >
              <Heart className="w-3.5 h-3.5 text-[#C9A227]" />
              <span>Wishlist</span>
            </Link>
            <Link
              href="/contact"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F9FAFB] hover:bg-[#F3F4F6] text-[#111111] font-medium transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#C9A227]" />
              <span>Support</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Orders Quick Table */}
      <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB]">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-medium text-[#111111]">Recent Orders</h2>
          <Link
            href="/account/orders"
            className="text-xs font-medium text-[#111111] hover:text-[#C9A227] inline-flex items-center gap-1"
          >
            <span>Track &amp; Invoices</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <p className="text-xs text-[#6B7280] py-6">Loading your recent orders...</p>
        ) : orders.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#6B7280]">
            You haven&apos;t placed any orders yet.{" "}
            <Link href="/shop" className="text-[#111111] underline font-medium">
              Browse Audio Collection
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[#E5E7EB]">
            {orders.slice(0, 5).map((ord) => (
              <div
                key={ord.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#111111]">#{ord.order_number}</span>
                    <StatusBadge status={ord.status} />
                  </div>
                  <p className="text-[11px] text-[#6B7280]">
                    Placed on{" "}
                    {ord.placed_at
                      ? new Date(ord.placed_at).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : "Recently"}
                    {ord.order_items && ord.order_items.length > 0
                      ? ` • ${ord.order_items.map((it) => it.name_snapshot).join(", ")}`
                      : ""}
                  </p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="font-semibold text-[#111111]">{formatINR(ord.total)}</span>
                  <Link
                    href="/account/orders"
                    className="px-3 py-1 rounded-full border border-[#E5E7EB] text-[11px] font-medium text-[#111111] hover:bg-[#F3F4F6]"
                  >
                    Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
