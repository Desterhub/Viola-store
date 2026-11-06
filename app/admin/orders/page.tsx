"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Download,
  Search,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  X,
  Printer,
  Truck,
  CheckCircle2,
  Package,
} from "lucide-react";
import { formatINR } from "@/lib/utils/currency";
import { createClient } from "@/lib/supabase/client";
import { InvoicePreviewModal } from "@/components/invoice/InvoicePreviewModal";
import { toast } from "sonner";

interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  amount: number;
  date: string;
  status: "New" | "Processing" | "Shipped" | "Delivered" | "Cancelled";
  paymentMethod: string;
  shippingAddress: string;
  trackingNumber?: string;
  courier?: string;
  rawOrder?: any;
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"All" | "New" | "Processing" | "Shipped" | "Delivered">("All");
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [previewInvoiceOrder, setPreviewInvoiceOrder] = useState<any | null>(null);
  const [newStatus, setNewStatus] = useState<AdminOrder["status"]>("Processing");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [courier, setCourier] = useState("BlueDart Express");
  const [searchQuery, setSearchQuery] = useState("");
  const [updating, setUpdating] = useState(false);

  const supabase = createClient();

  const fetchOrders = async () => {
    try {
      let data: any[] | null = null;

      // 1. Fetch through API endpoint (uses service-role client, bypasses client RLS issues)
      try {
        const res = await fetch("/api/admin/orders");
        if (res.ok) {
          const json = await res.json();
          data = json.orders;
        }
      } catch {
        // Fallback below
      }

      // 2. Direct client query fallback
      if (!data) {
        const fallback = await supabase
          .from("orders")
          .select("*")
          .order("placed_at", { ascending: false });
        data = fallback.data;
      }

      if (data) {
        const formatted: AdminOrder[] = data.map((o) => {
          let st: AdminOrder["status"] = "New";
          const rawSt = (o.status || "").toLowerCase();
          if (rawSt === "delivered") st = "Delivered";
          else if (rawSt === "shipped" || rawSt === "out_for_delivery") st = "Shipped";
          else if (rawSt === "processing") st = "Processing";
          else if (rawSt === "cancelled") st = "Cancelled";

          const addr = o.shipping_address as any;
          const addrLine = addr
            ? `${addr.line1 || ""}, ${addr.city || ""} ${addr.pincode || ""}`
            : "No address provided";

          return {
            id: o.id,
            orderNumber: `#${o.order_number}`,
            customerName: addr?.name || o.email?.split("@")[0] || "Customer",
            customerEmail: o.email || "N/A",
            amount: Number(o.total || 0),
            date: o.placed_at
              ? new Date(o.placed_at).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })
              : "Today",
            status: st,
            paymentMethod: o.payment_method || "Razorpay",
            shippingAddress: addrLine,
            trackingNumber: o.tracking_number,
            courier: o.courier,
            rawOrder: o,
          };
        });
        setOrders(formatted);
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const getStatusBadge = (status: AdminOrder["status"]) => {
    switch (status) {
      case "Delivered":
        return "bg-[#DCFCE7] text-[#15803D]";
      case "Shipped":
        return "bg-[#DBEAFE] text-[#1D4ED8]";
      case "Processing":
        return "bg-[#FEF3C7] text-[#92400E]";
      case "New":
        return "bg-[#DBEAFE] text-[#1D4ED8]";
      case "Cancelled":
        return "bg-[#FEE2E2] text-[#B91C1C]";
      default:
        return "bg-[#F9F7F3] text-[#736E67]";
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (activeTab !== "All" && o.status !== activeTab) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const counts = {
    All: orders.length,
    New: orders.filter((o) => o.status === "New").length,
    Processing: orders.filter((o) => o.status === "Processing").length,
    Shipped: orders.filter((o) => o.status === "Shipped").length,
    Delivered: orders.filter((o) => o.status === "Delivered").length,
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setUpdating(true);

    try {
      const dbStatus = newStatus.toLowerCase();

      // 1. Update via server API
      const patchRes = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: selectedOrder.id,
          status: dbStatus,
          trackingNumber: trackingNumber.trim() || null,
          courier: courier.trim() || null,
        }),
      });

      if (!patchRes.ok) {
        // Fallback to direct client update
        const { error } = await supabase
          .from("orders")
          .update({
            status: dbStatus,
            tracking_number: trackingNumber.trim() || null,
            courier: courier.trim() || null,
          })
          .eq("id", selectedOrder.id);

        if (error) throw error;
      }

      // Update local state
      setOrders((prev) =>
        prev.map((o) =>
          o.id === selectedOrder.id
            ? {
                ...o,
                status: newStatus,
                trackingNumber: trackingNumber.trim() || undefined,
                courier: courier.trim() || undefined,
              }
            : o
        )
      );

      toast.success(`Order ${selectedOrder.orderNumber} updated to ${newStatus}`);
      setSelectedOrder(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to update order");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-medium text-[#181614]">Orders</h1>
          <p className="text-xs text-[#736E67]">
            Monitor fulfillment, manage courier tracking, and update order statuses.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (orders.length === 0) {
                toast.info("No orders to export");
                return;
              }
              const csvContent =
                "data:text/csv;charset=utf-8," +
                ["Order ID,Customer,Email,Amount,Date,Status,Courier,Tracking"]
                  .concat(
                    orders.map(
                      (o) =>
                        `"${o.orderNumber}","${o.customerName}","${o.customerEmail}","${o.amount}","${o.date}","${o.status}","${o.courier || ""}","${o.trackingNumber || ""}"`
                    )
                  )
                  .join("\n");
              const encodedUri = encodeURI(csvContent);
              const link = document.createElement("a");
              link.setAttribute("href", encodedUri);
              link.setAttribute("download", `orders_export_${Date.now()}.csv`);
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              toast.success("Orders CSV exported");
            }}
            className="h-9 px-4 bg-white border border-[#EBE5DB] rounded-full text-xs font-medium text-[#181614] hover:bg-[#F9F7F3] inline-flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Tabs matching Image 4 */}
      <div className="flex items-center gap-2 border-b border-[#EBE5DB] overflow-x-auto no-scrollbar pb-1">
        {(["All", "New", "Processing", "Shipped", "Delivered"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-xs font-medium transition-colors border-b-2 whitespace-nowrap ${
              activeTab === tab
                ? "border-[#181614] text-[#181614]"
                : "border-transparent text-[#736E67] hover:text-[#181614]"
            }`}
          >
            {tab} <span className="opacity-70 text-[11px]">({counts[tab]})</span>
          </button>
        ))}
      </div>

      {/* Search Input */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.25} />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by order ID, customer, email..."
          className="w-full h-9 pl-9 pr-4 bg-white border border-[#EBE5DB] rounded-full text-xs text-[#181614] focus:outline-none focus:border-[#C9A227]"
        />
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-3xl border border-[#EBE5DB] overflow-hidden shadow-subtle">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#F9F7F3] border-b border-[#EBE5DB] text-[#736E67]">
                <th className="py-3 px-4 font-medium">Order ID</th>
                <th className="py-3 px-4 font-medium">Customer</th>
                <th className="py-3 px-4 font-medium">Amount</th>
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium">Payment</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F9F7F3]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#736E67]">
                    Loading orders...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#736E67]">
                    <Package className="w-8 h-8 mx-auto text-[#9CA3AF] mb-2" />
                    No orders match your filter.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#F9F7F3] transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-[#181614]">
                      {o.orderNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#181614]">{o.customerName}</div>
                      <div className="text-[11px] text-[#736E67]">{o.customerEmail}</div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#181614]">
                      {formatINR(o.amount)}
                    </td>
                    <td className="py-3.5 px-4 text-[#736E67]">{o.date}</td>
                    <td className="py-3.5 px-4 text-[#736E67]">{o.paymentMethod}</td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium ${getStatusBadge(o.status)}`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedOrder(o);
                          setNewStatus(o.status);
                          setTrackingNumber(o.trackingNumber || "");
                          setCourier(o.courier || "BlueDart Express");
                        }}
                        className="px-3 py-1 bg-[#181614] text-white hover:bg-black rounded-full text-xs font-medium"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Fulfillment Drawer / Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-floating border border-[#EBE5DB]">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-base font-semibold text-[#181614]">
                  Manage Order {selectedOrder.orderNumber}
                </h2>
                <p className="text-xs text-[#736E67]">
                  Customer: {selectedOrder.customerName} ({selectedOrder.customerEmail})
                </p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-1 text-[#736E67] hover:text-[#181614] rounded-full hover:bg-[#F9F7F3]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateStatus} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-[#181614] mb-1">
                  Update Fulfillment Status
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as AdminOrder["status"])}
                  className="w-full h-10 px-3 bg-[#F9F7F3] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#C9A227]"
                >
                  <option value="New">New (Ordered)</option>
                  <option value="Processing">Processing (Packed)</option>
                  <option value="Shipped">Shipped</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-[#181614] mb-1">
                  Courier Partner
                </label>
                <input
                  type="text"
                  value={courier}
                  onChange={(e) => setCourier(e.target.value)}
                  placeholder="e.g. BlueDart Express, Delhivery"
                  className="w-full h-10 px-3 bg-[#F9F7F3] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#C9A227]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#181614] mb-1">
                  AWB Tracking Number
                </label>
                <input
                  type="text"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="e.g. BLRD-9901423"
                  className="w-full h-10 px-3 bg-[#F9F7F3] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#C9A227]"
                />
              </div>

              <div className="pt-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setPreviewInvoiceOrder(selectedOrder.rawOrder || selectedOrder)}
                  className="text-xs font-semibold text-[#181614] hover:underline inline-flex items-center gap-1.5 cursor-pointer bg-[#F9F7F3] px-3.5 py-1.5 rounded-full border border-[#EBE5DB]"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Preview &amp; Print Bill</span>
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className="h-9 px-4 rounded-full border border-[#EBE5DB] text-[#736E67] hover:bg-[#F9F7F3]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={updating}
                    className="h-9 px-5 rounded-full bg-[#181614] text-white hover:bg-black font-medium disabled:opacity-50"
                  >
                    {updating ? "Saving..." : "Update Status"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* In-Page Tax Invoice & Watermark Bill Preview Modal */}
      {previewInvoiceOrder && (
        <InvoicePreviewModal
          order={previewInvoiceOrder}
          isOpen={!!previewInvoiceOrder}
          onClose={() => setPreviewInvoiceOrder(null)}
        />
      )}
    </div>
  );
}
