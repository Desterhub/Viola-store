"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  Download,
  RefreshCw,
  Search,
  X,
  Printer,
  Truck,
  CheckCircle2,
  Package,
  MapPin,
  Clock,
  CreditCard,
  User,
  Box,
  PackageCheck,
  Check,
  ShoppingBag,
  Trash2,
  MessageCircle,
} from "lucide-react";
import { formatINR } from "@/lib/utils/currency";
import { useAdminStore } from "@/hooks/useAdminStore";
import { InvoicePreviewModal } from "@/components/invoice/InvoicePreviewModal";
import { toast } from "sonner";

interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  amount: number;
  date: string;
  status: "New" | "Processing" | "Shipped" | "Delivered" | "Cancelled";
  rawStatus: string;
  paymentMethod: string;
  paymentStatus: string;
  shippingAddress: string;
  rawAddress: any;
  items: any[];
  trackingNumber?: string;
  courier?: string;
  rawOrder?: any;
}

function formatWhatsAppPhone(rawPhone?: string): string {
  const digits = String(rawPhone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  return digits.length >= 10 ? digits : "";
}

function buildWhatsAppStatusMessage(params: {
  order: AdminOrder;
  stage: AdminOrder["status"];
  courier?: string;
  trackingNumber?: string;
}): string {
  const { order, stage, courier, trackingNumber } = params;
  const stageMeta: Record<AdminOrder["status"], { label: string; note: string }> = {
    New: {
      label: "Order Confirmed (New)",
      note: "Thank you for your order with VIOLA Audio. Our team has confirmed your order and queued it for preparation.",
    },
    Processing: {
      label: "Processing (Packed & Quality Checked)",
      note: "Your audio gear has passed our quality inspection and is being carefully packed for dispatch.",
    },
    Shipped: {
      label: "Shipped (In Transit)",
      note: "Great news! Your order has been dispatched and is on its way to you.",
    },
    Delivered: {
      label: "Delivered",
      note: "Your VIOLA Audio order has been delivered. We hope it brings rich, meaningful sound to your space!",
    },
    Cancelled: {
      label: "Cancelled",
      note: "As updated in our system, this order has been marked as cancelled. Please reply here if you need any assistance or refund support.",
    },
  };

  const info = stageMeta[stage] || stageMeta.New;
  const itemsLines =
    order.items && order.items.length > 0
      ? order.items
          .map(
            (it: any) =>
              `• ${it.name_snapshot || "VIOLA Audio Gear"} (Qty: ${it.qty || 1}) — ${formatINR(
                (Number(it.unit_price) || 0) * (Number(it.qty) || 1)
              )}`
          )
          .join("\n")
      : `• Order ${order.orderNumber}`;

  const trackingLines: string[] = [];
  if (stage === "Shipped" || stage === "Delivered") {
    if (courier?.trim()) trackingLines.push(`*Courier Partner:* ${courier.trim()}`);
    if (trackingNumber?.trim()) trackingLines.push(`*Tracking / AWB:* ${trackingNumber.trim()}`);
  }

  return [
    `Hello ${order.customerName || "Valued Customer"},`,
    "",
    `Greetings from *VIOLA Audio*. Here is an update regarding your order:`,
    "",
    `*Order ID:* ${order.orderNumber}`,
    `*Order Date:* ${order.date}`,
    `*Current Status:* ${info.label}`,
    `*Order Total:* ${formatINR(order.amount)}`,
    ...(trackingLines.length > 0 ? ["", ...trackingLines] : []),
    "",
    `*Items Ordered:*`,
    itemsLines,
    "",
    info.note,
    "",
    `View live status & invoice: https://viola-store.vercel.app/account/orders`,
    "",
    `Warm regards,`,
    `*VIOLA Audio Concierge*`,
  ].join("\n");
}

function getWhatsAppUpdateUrl(params: {
  order: AdminOrder;
  stage: AdminOrder["status"];
  courier?: string;
  trackingNumber?: string;
}): string {
  const phone = formatWhatsAppPhone(params.order.customerPhone);
  const text = encodeURIComponent(buildWhatsAppStatusMessage(params));
  return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
}

export default function AdminOrdersPage() {
  const storeOrders = useAdminStore((s) => s.orders);
  const hasHydratedOrders = useAdminStore((s) => s.hasHydratedOrders);
  const syncFromServer = useAdminStore((s) => s.syncFromServer);
  const patchOrderLocal = useAdminStore((s) => s.patchOrderLocal);
  const removeOrderLocal = useAdminStore((s) => s.removeOrderLocal);
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"All" | "New" | "Processing" | "Shipped" | "Delivered">("All");
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [previewInvoiceOrder, setPreviewInvoiceOrder] = useState<any | null>(null);
  const [newStatus, setNewStatus] = useState<AdminOrder["status"]>("Processing");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [courier, setCourier] = useState("BlueDart Express");
  const [searchQuery, setSearchQuery] = useState("");
  const [updating, setUpdating] = useState(false);

  const orders: AdminOrder[] = React.useMemo(() => {
    return storeOrders.map((o) => {
      let st: AdminOrder["status"] = "New";
      const rawSt = (o.status || "").toLowerCase();
      if (rawSt === "delivered") st = "Delivered";
      else if (rawSt === "shipped" || rawSt === "out_for_delivery") st = "Shipped";
      else if (rawSt === "processing" || rawSt === "packed") st = "Processing";
      else if (rawSt === "cancelled") st = "Cancelled";

      const addr = o.shipping_address as any;
      const addrLine = addr
        ? [addr.line1, addr.line2, addr.city, addr.state, addr.pincode].filter(Boolean).join(", ")
        : "No address provided";

      return {
        id: o.id,
        orderNumber: `#${o.order_number}`,
        customerName: addr?.name || o.email?.split("@")[0] || "Customer",
        customerEmail: o.email || "N/A",
        customerPhone: addr?.phone || o.phone || "—",
        amount: Number(o.total || 0),
        date: o.placed_at
          ? new Date(o.placed_at).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })
          : "Today",
        status: st,
        rawStatus: o.status || "new",
        paymentMethod: o.payment_method || "Razorpay",
        paymentStatus: o.payment_status || "PAID",
        shippingAddress: addrLine,
        rawAddress: addr || {},
        items: o.order_items || [],
        trackingNumber: o.tracking_number || undefined,
        courier: o.courier || undefined,
        rawOrder: o,
      };
    });
  }, [storeOrders]);

  const loading = !hasHydratedOrders && orders.length === 0;

  const handleDeleteOrder = async (order: AdminOrder) => {
    const confirmed = window.confirm(
      `Delete order ${order.orderNumber} (${order.customerName}) permanently from orders & customer history?`
    );
    if (!confirmed) return;

    setDeletingOrderId(order.id);
    try {
      const res = await fetch(
        `/api/admin/orders?orderId=${encodeURIComponent(order.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete order");

      removeOrderLocal(order.id);
      if (selectedOrder?.id === order.id) {
        setSelectedOrder(null);
      }
      toast.success(`Order ${order.orderNumber} deleted`);
      await fetchOrders(true);
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete order");
    } finally {
      setDeletingOrderId(null);
    }
  };

  const fetchOrders = async (force = false) => {
    await syncFromServer(force);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialQ = params.get("q");
    if (initialQ) setSearchQuery(initialQ);

    fetchOrders();

    const handleFocus = () => {
      fetchOrders(false);
    };
    window.addEventListener("focus", handleFocus);

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchOrders(true);
      }
    }, 15000);

    return () => {
      window.removeEventListener("focus", handleFocus);
      clearInterval(interval);
    };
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
        return "bg-[#FAF6F0] text-[#736E67]";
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

  const saveOrderStatus = async (openWhatsAppAfterSave: boolean) => {
    if (!selectedOrder) return;

    setUpdating(true);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: selectedOrder.id,
          status: newStatus.toLowerCase(),
          trackingNumber: trackingNumber.trim() || undefined,
          courier: courier.trim() || undefined,
          note: `Fulfillment status updated to ${newStatus} by Admin`,
        }),
      });

      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error || "Failed to update order");
      }

      patchOrderLocal(selectedOrder.id, {
        status: newStatus.toLowerCase(),
        tracking_number: trackingNumber.trim() || undefined,
        courier: courier.trim() || undefined,
      });

      const waUrl = getWhatsAppUpdateUrl({
        order: selectedOrder,
        stage: newStatus,
        courier,
        trackingNumber,
      });

      if (openWhatsAppAfterSave) {
        window.open(waUrl, "_blank", "noopener,noreferrer");
        toast.success(
          `Order ${selectedOrder.orderNumber} updated to ${newStatus} — opening WhatsApp`
        );
      } else {
        toast.success(`Order ${selectedOrder.orderNumber} updated to ${newStatus}`, {
          action: {
            label: "WhatsApp Customer",
            onClick: () => window.open(waUrl, "_blank", "noopener,noreferrer"),
          },
        });
      }

      setSelectedOrder(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to update order");
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveOrderStatus(false);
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

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            onClick={async () => {
              try {
                const res = await fetch("/api/admin/recover-fallback", { method: "POST" });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error || "Recovery failed");
                if (data.restoredCount > 0) {
                  toast.success(
                    `Restored ${data.restoredCount} order(s) (#${data.restoredOrderNumbers.join(", #")}) to Supabase`
                  );
                  await fetchOrders(true);
                } else if (!data.dbReachable) {
                  toast.error("Database unreachable right now");
                } else {
                  toast.info(
                    "No un-synced fallback orders found in this browser's cookies. Visit /account/orders in the browser that placed the order to auto-sync it."
                  );
                }
              } catch (err: any) {
                toast.error(err?.message || "Failed to recover browser orders");
              }
            }}
            className="h-9 px-4 bg-white border border-[#EBE5DB] rounded-full text-xs font-medium text-[#181614] hover:bg-[#FAF6F0] inline-flex items-center gap-1.5 transition-colors"
            title="Restore any orders stored in this browser's fallback cookies into Supabase"
          >
            <span>Recover Browser Orders</span>
          </button>
          <button
            onClick={() => {
              fetchOrders(true);
              toast.success("Orders refreshed");
            }}
            className="h-9 px-4 bg-white border border-[#EBE5DB] rounded-full text-xs font-medium text-[#181614] hover:bg-[#FAF6F0] inline-flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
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
            className="h-9 px-4 bg-white border border-[#EBE5DB] rounded-full text-xs font-medium text-[#181614] hover:bg-[#FAF6F0] inline-flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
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
              <tr className="bg-[#FAF6F0] border-b border-[#EBE5DB] text-[#736E67]">
                <th className="py-3 px-4 font-medium">Order ID</th>
                <th className="py-3 px-4 font-medium">Customer</th>
                <th className="py-3 px-4 font-medium">Amount</th>
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium">Payment</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FAF6F0]">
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
                  <tr key={o.id} className="hover:bg-[#FAF6F0]/60 transition-colors">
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
                    <td className="py-3.5 px-4 text-[#736E67] uppercase">{o.paymentMethod}</td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium capitalize ${getStatusBadge(o.status)}`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => {
                          setSelectedOrder(o);
                          setNewStatus(o.status);
                          setTrackingNumber(o.trackingNumber || "");
                          setCourier(o.courier || "BlueDart Express");
                        }}
                        className="px-3.5 py-1 bg-[#181614] text-white hover:bg-black rounded-full text-xs font-medium cursor-pointer transition-colors"
                      >
                        Manage
                      </button>
                      <button
                        onClick={() => handleDeleteOrder(o)}
                        disabled={deletingOrderId === o.id}
                        title={`Delete ${o.orderNumber}`}
                        className="p-1.5 rounded-full border border-red-200 text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50 align-middle"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* COMPREHENSIVE ORDER MANAGEMENT MODAL */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-[#FAF6F0] rounded-[24px] max-w-2xl w-full shadow-2xl border border-[#EAE2D5] overflow-hidden my-auto">
            
            {/* Modal Header in Burgundy Style */}
            <div className="bg-[#581825] p-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center">
                  <Package className="w-5 h-5 text-white stroke-[1.5]" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-serif font-medium text-lg text-white">
                      Order {selectedOrder.orderNumber}
                    </h2>
                    <span className="bg-[#FDFBF7] text-[#581825] px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase">
                      {selectedOrder.status}
                    </span>
                  </div>
                  <p className="text-white/80 text-xs">
                    Placed on {selectedOrder.date} • {formatINR(selectedOrder.amount)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewInvoiceOrder(selectedOrder.rawOrder || selectedOrder)}
                  className="h-8 px-3.5 bg-white text-[#581825] hover:bg-[#FDFBF7] rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5 text-[#581825]" />
                  <span>View Bill</span>
                </button>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto text-xs">
              
              {/* Customer & Shipping Details */}
              <div className="bg-[#FDFBF7] p-4 rounded-xl border border-[#EBE3D5] space-y-2">
                <div className="flex items-center justify-between gap-2 border-b border-[#EBE3D5] pb-1.5">
                  <div className="flex items-center gap-2 font-serif font-semibold text-[#1C1614] text-xs uppercase tracking-wider">
                    <User className="w-3.5 h-3.5 text-[#581825]" />
                    <span>Customer &amp; Shipping Destination</span>
                  </div>
                  <a
                    href={getWhatsAppUpdateUrl({
                      order: selectedOrder,
                      stage: newStatus,
                      courier,
                      trackingNumber,
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] hover:bg-[#BBF7D0] text-[11px] font-semibold transition-colors"
                    title="Open pre-filled professional order update message on WhatsApp"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp Customer</span>
                  </a>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <div className="font-bold text-[#1C1614] text-sm">{selectedOrder.customerName}</div>
                    <div className="text-[#82736C]">{selectedOrder.customerEmail}</div>
                    <div className="text-[#82736C]">Phone: {selectedOrder.customerPhone}</div>
                  </div>
                  <div>
                    <div className="font-medium text-[#1C1614]">Delivery Address:</div>
                    <div className="text-[#4B5563] leading-relaxed">{selectedOrder.shippingAddress}</div>
                  </div>
                </div>
              </div>

              {/* Items in Order */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 font-serif font-semibold text-[#1C1614] text-xs uppercase tracking-wider">
                  <ShoppingBag className="w-3.5 h-3.5 text-[#581825]" />
                  <span>Items Purchased ({selectedOrder.items.length})</span>
                </div>

                <div className="space-y-2">
                  {selectedOrder.items.map((item: any, i: number) => (
                    <div
                      key={item.id || i}
                      className="bg-[#FDFBF7] p-3 rounded-xl border border-[#EBE3D5] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 bg-white rounded-lg border border-[#EBE3D5] shrink-0 p-1 flex items-center justify-center relative">
                          {item.image_snapshot ? (
                            <Image
                              src={item.image_snapshot}
                              alt={item.name_snapshot}
                              fill
                              className="object-contain p-1"
                            />
                          ) : (
                            <Package className="w-5 h-5 text-[#8C7D73]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-medium text-[#1C1614] truncate">{item.name_snapshot}</h4>
                          <div className="text-[11px] text-[#82736C]">
                            Qty: {item.qty} • Rate: {formatINR(item.unit_price)}
                            {item.sku_snapshot ? ` • SKU: ${item.sku_snapshot}` : ""}
                          </div>
                        </div>
                      </div>
                      <span className="font-semibold text-[#1C1614] shrink-0 font-serif">
                        {formatINR(item.qty * item.unit_price)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Fulfillment Status & Courier Update Form */}
              <form onSubmit={handleUpdateStatus} className="bg-[#FDFBF7] p-5 rounded-xl border border-[#EBE3D5] space-y-4">
                <div className="flex items-center gap-2 font-serif font-semibold text-[#1C1614] text-xs uppercase tracking-wider border-b border-[#EBE3D5] pb-2">
                  <Truck className="w-3.5 h-3.5 text-[#581825]" />
                  <span>Manage Fulfillment &amp; Tracking</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-medium text-[#1C1614] mb-1">
                      Order Stage
                    </label>
                    <select
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value as AdminOrder["status"])}
                      className="w-full h-9 px-2.5 bg-white border border-[#EBE3D5] rounded-lg text-[#1C1614] focus:outline-none focus:border-[#581825]"
                    >
                      <option value="New">1. New (Ordered)</option>
                      <option value="Processing">2. Processing (Packed)</option>
                      <option value="Shipped">3. Shipped</option>
                      <option value="Delivered">4. Delivered</option>
                      <option value="Cancelled">5. Cancelled</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-medium text-[#1C1614] mb-1">
                      Courier Partner
                    </label>
                    <input
                      type="text"
                      value={courier}
                      onChange={(e) => setCourier(e.target.value)}
                      placeholder="e.g. BlueDart Express"
                      className="w-full h-9 px-2.5 bg-white border border-[#EBE3D5] rounded-lg text-[#1C1614] focus:outline-none focus:border-[#581825]"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-[#1C1614] mb-1">
                      AWB / Tracking Number
                    </label>
                    <input
                      type="text"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      placeholder="e.g. BLRD-9901423"
                      className="w-full h-9 px-2.5 bg-white border border-[#EBE3D5] rounded-lg text-[#1C1614] focus:outline-none focus:border-[#581825]"
                    />
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#EBE3D5]">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPreviewInvoiceOrder(selectedOrder.rawOrder || selectedOrder)}
                      className="text-xs text-[#581825] font-semibold hover:underline inline-flex items-center gap-1.5"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Open Full Tax Invoice</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteOrder(selectedOrder)}
                      disabled={deletingOrderId === selectedOrder.id}
                      className="text-xs text-red-600 font-medium hover:underline inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{deletingOrderId === selectedOrder.id ? "Deleting..." : "Delete Order"}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(null)}
                      className="h-9 px-4 rounded-full border border-[#EBE3D5] text-[#736E67] hover:bg-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => saveOrderStatus(true)}
                      className="h-9 px-4 rounded-full bg-[#15803D] text-white hover:bg-[#166534] font-semibold shadow-xs disabled:opacity-50 cursor-pointer inline-flex items-center gap-1.5 transition-colors"
                      title="Save this status update and open a pre-filled WhatsApp message to the customer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{updating ? "Saving..." : "Save & WhatsApp"}</span>
                    </button>
                    <button
                      type="submit"
                      disabled={updating}
                      className="h-9 px-5 rounded-full bg-[#581825] text-white hover:bg-[#46121C] font-semibold shadow-xs disabled:opacity-50 cursor-pointer"
                    >
                      {updating ? "Saving..." : "Save & Update Order"}
                    </button>
                  </div>
                </div>
              </form>

            </div>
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
