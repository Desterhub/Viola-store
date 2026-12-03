"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  RefreshCw,
  Users,
  X,
  ShoppingBag,
  MapPin,
} from "lucide-react";
import { formatINR } from "@/lib/utils/currency";
import { StatusBadge } from "@/components/common/StatusBadge";
import { toast } from "sonner";

interface CustomerOrderSummary {
  id: string;
  order_number: number;
  total: number;
  status: string;
  placed_at: string;
  shipping_address?: any;
}

interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  ordersCount: number;
  totalSpent: number;
  joinedDate: string;
  isBlocked: boolean;
  orders?: CustomerOrderSummary[];
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  const fetchCustomers = useCallback(async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      const res = await fetch("/api/admin/customers", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.customers)) {
          setCustomers(json.customers);
        }
      }
    } catch {
      // Keep existing state on transient error
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomers();

    const handleFocus = () => fetchCustomers();
    window.addEventListener("focus", handleFocus);

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchCustomers();
      }
    }, 10000);

    return () => {
      window.removeEventListener("focus", handleFocus);
      clearInterval(interval);
    };
  }, [fetchCustomers]);

  const toggleBlock = async (customer: Customer) => {
    const newBlockedState = !customer.isBlocked;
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

      setCustomers((prev) =>
        prev.map((c) => (c.id === customer.id ? { ...c, isBlocked: newBlockedState } : c))
      );

      if (newBlockedState) {
        toast.error(`Blocked ${customer.name}`);
      } else {
        toast.success(`Unblocked ${customer.name}`);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update customer status");
    }
  };

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.toLowerCase().includes(search.toLowerCase())
  );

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
          <h1 className="text-xl sm:text-2xl font-medium text-[#181614]">
            Customers ({customers.length})
          </h1>
        </div>

        <button
          onClick={() => {
            fetchCustomers(true);
            toast.success("Customers refreshed");
          }}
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
                <th className="py-3 px-3 font-medium">Customer</th>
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
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F9F7F3] transition-colors">
                    <td className="py-3.5 px-3">
                      <div className="font-medium text-[#181614]">{c.name}</div>
                      <div className="text-[11px] text-[#9CA3AF]">{c.email}</div>
                    </td>
                    <td className="py-3.5 px-3 text-[#736E67]">{c.phone}</td>
                    <td className="py-3.5 px-3 font-medium text-[#181614]">{c.ordersCount}</td>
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
                    <td className="py-3.5 px-3 text-right space-x-2">
                      {c.orders && c.orders.length > 0 && (
                        <button
                          onClick={() => setSelectedCustomer(c)}
                          className="px-3 py-1 rounded-full text-[11px] font-medium bg-[#181614] text-white hover:bg-black transition-colors"
                        >
                          View Orders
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
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Detail & Orders Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#EBE5DB] space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-[#EBE5DB] pb-4">
              <div>
                <h2 className="text-lg font-medium text-[#181614]">{selectedCustomer.name}</h2>
                <p className="text-xs text-[#736E67]">{selectedCustomer.email}</p>
                <p className="text-xs text-[#736E67] mt-0.5">Phone: {selectedCustomer.phone}</p>
              </div>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="p-1.5 rounded-full hover:bg-[#F9F7F3] text-[#736E67]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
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
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#736E67] flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5 text-[#C9A227]" />
                <span>Order History</span>
              </h3>
              {(selectedCustomer.orders || []).map((ord) => {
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
                      <span className="font-semibold text-[#181614]">#{ord.order_number}</span>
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
                    {addrStr && (
                      <div className="flex items-start gap-1.5 text-[11px] text-[#736E67] pt-1 border-t border-[#EBE5DB]">
                        <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#C9A227]" />
                        <span>{addrStr}</span>
                      </div>
                    )}
                    <div className="pt-1">
                      <Link
                        href={`/admin/orders?q=${encodeURIComponent(String(ord.order_number))}`}
                        className="text-[11px] font-medium text-[#181614] underline hover:text-[#C9A227]"
                      >
                        Manage Order #{ord.order_number} →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
