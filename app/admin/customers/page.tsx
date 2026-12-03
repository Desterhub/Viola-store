"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  RefreshCw,
  Users,
  X,
  ShoppingBag,
  MapPin,
  Trash2,
  ChevronDown,
  ChevronRight,
  CornerDownRight,
} from "lucide-react";
import { formatINR } from "@/lib/utils/currency";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useAdminStore, type SyncedCustomer } from "@/hooks/useAdminStore";
import { toast } from "sonner";

function getCustomerTier(ordersCount: number) {
  if (ordersCount >= 3) {
    return {
      label: "VIP Collector",
      className: "bg-[#FEF3C7] text-[#92400E] border border-[#C9A227]/40",
    };
  }
  if (ordersCount === 2) {
    return {
      label: "Repeat Buyer",
      className: "bg-[#DBEAFE] text-[#1D4ED8]",
    };
  }
  if (ordersCount === 1) {
    return {
      label: "Customer",
      className: "bg-[#F3F4F6] text-[#374151]",
    };
  }
  return {
    label: "Registered",
    className: "bg-[#F3F4F6] text-[#6B7280]",
  };
}

export default function AdminCustomersPage() {
  const customers = useAdminStore((s) => s.customers);
  const hasHydratedCustomers = useAdminStore((s) => s.hasHydratedCustomers);
  const syncFromServer = useAdminStore((s) => s.syncFromServer);
  const patchCustomerLocal = useAdminStore((s) => s.patchCustomerLocal);
  const removeOrderLocal = useAdminStore((s) => s.removeOrderLocal);

  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedCustomerEmail, setSelectedCustomerEmail] = useState<string | null>(null);
  const [expandedEmails, setExpandedEmails] = useState<Record<string, boolean>>({});
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);

  useEffect(() => {
    syncFromServer();

    const handleFocus = () => syncFromServer(false);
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

  const selectedCustomer = useMemo(
    () =>
      selectedCustomerEmail
        ? customers.find((c) => c.email === selectedCustomerEmail) || null
        : null,
    [customers, selectedCustomerEmail]
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await syncFromServer(true);
    setRefreshing(false);
    toast.success("Customers refreshed");
  };

  const toggleExpand = (email: string) => {
    setExpandedEmails((prev) => ({ ...prev, [email]: !prev[email] }));
  };

  const handleDeleteOrderFromCustomer = async (
    orderId: string,
    orderNumber: number,
    customerName: string
  ) => {
    const confirmed = window.confirm(
      `Delete order #${orderNumber} from ${customerName}'s history permanently?`
    );
    if (!confirmed) return;

    setDeletingOrderId(orderId);
    try {
      const res = await fetch(
        `/api/admin/orders?orderId=${encodeURIComponent(orderId)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete order");

      removeOrderLocal(orderId);
      toast.success(`Order #${orderNumber} removed from customer history`);
      await syncFromServer(true);
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete order");
    } finally {
      setDeletingOrderId(null);
    }
  };

  const toggleBlock = async (customer: SyncedCustomer) => {
    const newBlockedState = !customer.isBlocked;
    patchCustomerLocal(customer.id, { isBlocked: newBlockedState });

    try {
      const res = await fetch("/api/admin/customers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: customer.id,
          email: customer.email,
          isBlocked: newBlockedState,
        }),
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error || "Failed to update customer status");
      }

      if (newBlockedState) {
        toast.error(`Blocked ${customer.name}`);
      } else {
        toast.success(`Unblocked ${customer.name}`);
      }
    } catch (err: any) {
      patchCustomerLocal(customer.id, { isBlocked: customer.isBlocked });
      toast.error(err.message || "Failed to update customer status");
    }
  };

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.toLowerCase().includes(search.toLowerCase())
  );

  const loading = !hasHydratedCustomers && customers.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EBE5DB]">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/dashboard"
            className="p-1.5 rounded-full hover:bg-[#F9F7F3] text-[#736E67] hover:text-[#181614]"
          >
            <ArrowLeft className="w-5 h-5 stroke-[1.5]" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-medium text-[#181614]">
              Customers ({customers.length})
            </h1>
            <p className="text-xs text-[#736E67]">
              Customer hierarchy, repeat order history, lifetime expenditure, and order controls.
            </p>
          </div>
        </div>

        <button
          onClick={handleRefresh}
          className="self-start sm:self-auto h-9 px-4 bg-white border border-[#EBE5DB] rounded-full text-xs font-medium text-[#181614] hover:bg-[#FAF6F0] inline-flex items-center gap-1.5 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-[#EBE5DB] p-6 shadow-subtle space-y-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers by name, email, or phone..."
            className="w-full h-10 pl-10 pr-4 bg-[#F9F7F3] rounded-full text-xs text-[#181614] border border-[#EBE5DB] focus:bg-white focus:border-[#C9A227] focus:outline-none transition-all"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EBE5DB] text-[#736E67]">
                <th className="py-3 px-3 font-medium">Customer &amp; Tier</th>
                <th className="py-3 px-3 font-medium">Phone</th>
                <th className="py-3 px-3 font-medium">Orders</th>
                <th className="py-3 px-3 font-medium">Lifetime Spend</th>
                <th className="py-3 px-3 font-medium">Joined</th>
                <th className="py-3 px-3 font-medium">Status</th>
                <th className="py-3 px-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F9F7F3]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#736E67]">
                    Loading customer directory...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#736E67]">
                    <Users className="w-8 h-8 mx-auto text-[#9CA3AF] mb-2" />
                    No registered customers found.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const isExpanded = Boolean(expandedEmails[c.email]);
                  const tier = getCustomerTier(c.ordersCount);
                  const hasOrders = Boolean(c.orders && c.orders.length > 0);
                  return (
                    <React.Fragment key={c.id}>
                      <tr className="hover:bg-[#F9F7F3] transition-colors">
                        <td className="py-3.5 px-3">
                          <div className="flex items-start gap-2">
                            {hasOrders ? (
                              <button
                                onClick={() => toggleExpand(c.email)}
                                className="mt-0.5 p-0.5 rounded hover:bg-[#EBE5DB] text-[#736E67]"
                                title={isExpanded ? "Collapse order hierarchy" : "Expand order hierarchy"}
                              >
                                {isExpanded ? (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronRight className="w-3.5 h-3.5" />
                                )}
                              </button>
                            ) : (
                              <span className="w-4.5 inline-block" />
                            )}
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-medium text-[#181614]">{c.name}</span>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${tier.className}`}>
                                  {tier.label}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#9CA3AF]">{c.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-[#736E67]">{c.phone}</td>
                        <td className="py-3.5 px-3 font-medium text-[#181614]">
                          {hasOrders ? (
                            <button
                              onClick={() => toggleExpand(c.email)}
                              className="inline-flex items-center gap-1 underline decoration-[#C9A227]/60 underline-offset-2 hover:text-[#C9A227]"
                            >
                              <span>{c.ordersCount}</span>
                              <span className="text-[10px] text-[#6B7280]">
                                ({isExpanded ? "hide" : "tree"})
                              </span>
                            </button>
                          ) : (
                            c.ordersCount
                          )}
                        </td>
                        <td className="py-3.5 px-3 font-semibold text-[#181614]">
                          {formatINR(c.totalSpent)}
                        </td>
                        <td className="py-3.5 px-3 text-[#736E67]">{c.joinedDate}</td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                              c.isBlocked
                                ? "bg-[#FEE2E2] text-[#B91C1C]"
                                : "bg-[#DCFCE7] text-[#15803D]"
                            }`}
                          >
                            {c.isBlocked ? "Blocked" : "Active"}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-right space-x-2 whitespace-nowrap">
                          {hasOrders && (
                            <button
                              onClick={() => setSelectedCustomerEmail(c.email)}
                              className="px-3 py-1 rounded-full text-[11px] font-medium bg-[#181614] text-white hover:bg-black transition-colors"
                            >
                              History ({c.ordersCount})
                            </button>
                          )}
                          <button
                            onClick={() => toggleBlock(c)}
                            className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors ${
                              c.isBlocked
                                ? "border border-[#16A34A] text-[#16A34A] hover:bg-green-50"
                                : "border border-red-300 text-red-600 hover:bg-red-50"
                            }`}
                          >
                            {c.isBlocked ? "Unblock" : "Block"}
                          </button>
                        </td>
                      </tr>

                      {/* Expandable Hierarchical Order Tree per Customer */}
                      {isExpanded && hasOrders && (
                        <tr className="bg-[#FAF8F4]">
                          <td colSpan={7} className="px-6 py-3">
                            <div className="border-l-2 border-[#C9A227]/60 pl-4 space-y-2">
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#736E67]">
                                Order Hierarchy for {c.name} ({c.ordersCount} total • Avg{" "}
                                {formatINR(Math.round(c.totalSpent / Math.max(1, c.ordersCount)))})
                              </p>
                              {(c.orders || []).map((ord, idx) => {
                                const itemsSummary =
                                  ord.order_items && ord.order_items.length > 0
                                    ? ord.order_items
                                        .map((it: any) => `${it.name_snapshot} × ${it.qty}`)
                                        .join(", ")
                                    : null;
                                return (
                                  <div
                                    key={ord.id}
                                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white rounded-xl border border-[#EBE5DB] px-3.5 py-2.5 text-xs"
                                  >
                                    <div className="flex items-start gap-2 min-w-0">
                                      <CornerDownRight className="w-3.5 h-3.5 text-[#C9A227] shrink-0 mt-0.5" />
                                      <div className="min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <span className="font-semibold text-[#181614]">
                                            #{ord.order_number}
                                          </span>
                                          {idx === 0 && (
                                            <span className="px-2 py-0.5 rounded-full bg-[#F3F4F6] text-[10px] font-medium text-[#111111]">
                                              Latest
                                            </span>
                                          )}
                                          <StatusBadge status={ord.status} />
                                          <span className="text-[11px] text-[#736E67]">
                                            {ord.placed_at
                                              ? new Date(ord.placed_at).toLocaleDateString("en-IN", {
                                                  day: "numeric",
                                                  month: "short",
                                                  year: "numeric",
                                                })
                                              : "Recent"}
                                          </span>
                                        </div>
                                        {itemsSummary && (
                                          <p className="text-[11px] text-[#6B7280] truncate mt-0.5">
                                            {itemsSummary}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                                      <span className="font-semibold text-[#181614]">
                                        {formatINR(ord.total)}
                                      </span>
                                      <Link
                                        href={`/admin/orders?q=${encodeURIComponent(String(ord.order_number))}`}
                                        className="px-2.5 py-1 rounded-full border border-[#EBE5DB] text-[11px] font-medium text-[#181614] hover:bg-[#F3F4F6]"
                                      >
                                        Manage
                                      </Link>
                                      <button
                                        onClick={() =>
                                          handleDeleteOrderFromCustomer(
                                            ord.id,
                                            ord.order_number,
                                            c.name
                                          )
                                        }
                                        disabled={deletingOrderId === ord.id}
                                        className="p-1.5 rounded-full border border-red-200 text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
                                        title={`Delete order #${ord.order_number}`}
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Detail & Orders Hierarchy Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#EBE5DB] space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-[#EBE5DB] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-medium text-[#181614]">{selectedCustomer.name}</h2>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                      getCustomerTier(selectedCustomer.ordersCount).className
                    }`}
                  >
                    {getCustomerTier(selectedCustomer.ordersCount).label}
                  </span>
                </div>
                <p className="text-xs text-[#736E67]">{selectedCustomer.email}</p>
                <p className="text-xs text-[#736E67] mt-0.5">Phone: {selectedCustomer.phone}</p>
              </div>
              <button
                onClick={() => setSelectedCustomerEmail(null)}
                className="p-1.5 rounded-full hover:bg-[#F9F7F3] text-[#736E67]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-[#F9F7F3] rounded-2xl border border-[#EBE5DB]">
                <span className="text-[#736E67] block">Total Orders</span>
                <span className="text-base font-semibold text-[#181614]">
                  {selectedCustomer.ordersCount}
                </span>
              </div>
              <div className="p-3 bg-[#F9F7F3] rounded-2xl border border-[#EBE5DB]">
                <span className="text-[#736E67] block">Lifetime Spend</span>
                <span className="text-base font-semibold text-[#181614]">
                  {formatINR(selectedCustomer.totalSpent)}
                </span>
              </div>
              <div className="p-3 bg-[#F9F7F3] rounded-2xl border border-[#EBE5DB]">
                <span className="text-[#736E67] block">Avg Order</span>
                <span className="text-base font-semibold text-[#181614]">
                  {formatINR(
                    Math.round(
                      selectedCustomer.totalSpent / Math.max(1, selectedCustomer.ordersCount)
                    )
                  )}
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#736E67] flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5 text-[#C9A227]" />
                <span>Chronological Order Hierarchy</span>
              </h3>
              {(selectedCustomer.orders || []).length === 0 ? (
                <p className="text-xs text-[#736E67] py-4 text-center">
                  No remaining orders in this customer&apos;s history.
                </p>
              ) : (
                (selectedCustomer.orders || []).map((ord, idx) => {
                  const addr = ord.shipping_address;
                  const addrStr = addr
                    ? [addr.line1, addr.city, addr.state, addr.pincode].filter(Boolean).join(", ")
                    : "";
                  return (
                    <div
                      key={ord.id}
                      className="p-3.5 rounded-2xl border border-[#EBE5DB] bg-[#FAF8F4] space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#181614]">#{ord.order_number}</span>
                          {idx === 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-white border border-[#EBE5DB] text-[10px] font-medium text-[#111111]">
                              Most Recent
                            </span>
                          )}
                        </div>
                        <StatusBadge status={ord.status} />
                      </div>
                      <div className="flex items-center justify-between text-[#736E67]">
                        <span>
                          {ord.placed_at
                            ? new Date(ord.placed_at).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })
                            : "Recent"}
                        </span>
                        <span className="font-semibold text-[#181614]">{formatINR(ord.total)}</span>
                      </div>
                      {ord.order_items && ord.order_items.length > 0 && (
                        <div className="text-[11px] text-[#6B7280] space-y-0.5 pt-1 border-t border-[#EBE5DB]/70">
                          {ord.order_items.map((it: any, itemIdx: number) => (
                            <div key={it.id || itemIdx} className="flex justify-between gap-2">
                              <span className="truncate">
                                {it.name_snapshot} × {it.qty}
                              </span>
                              <span className="shrink-0 font-medium text-[#181614]">
                                {formatINR(Number(it.unit_price || 0) * Number(it.qty || 1))}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                      {addrStr && (
                        <div className="flex items-start gap-1.5 text-[11px] text-[#736E67] pt-1 border-t border-[#EBE5DB]">
                          <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#C9A227]" />
                          <span>{addrStr}</span>
                        </div>
                      )}
                      <div className="pt-1 flex items-center justify-between">
                        <Link
                          href={`/admin/orders?q=${encodeURIComponent(String(ord.order_number))}`}
                          className="text-[11px] font-medium text-[#181614] underline hover:text-[#C9A227]"
                        >
                          Manage Order #{ord.order_number} →
                        </Link>
                        <button
                          onClick={() =>
                            handleDeleteOrderFromCustomer(
                              ord.id,
                              ord.order_number,
                              selectedCustomer.name
                            )
                          }
                          disabled={deletingOrderId === ord.id}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-red-600 hover:underline disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{deletingOrderId === ord.id ? "Deleting..." : "Delete Order"}</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
