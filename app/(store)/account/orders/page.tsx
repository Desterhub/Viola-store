"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronDown,
  ChevronUp,
  Download,
  Headphones,
  Check,
  ShoppingBag,
  Package,
  Award,
} from "lucide-react";
import { formatINR } from "@/lib/utils/currency";
import { createClient } from "@/lib/supabase/client";
import { CertificateModal } from "@/components/account/CertificateModal";
import { InvoicePreviewModal } from "@/components/invoice/InvoicePreviewModal";
import { toast } from "sonner";

interface OrderItem {
  id: string;
  name_snapshot: string;
  variant_label?: string;
  unit_price: number;
  qty: number;
  image_snapshot: string;
}

interface RealOrder {
  id: string;
  order_number: number;
  placed_at: string;
  status: string;
  total: number;
  subtotal: number;
  shipping_fee: number;
  discount: number;
  shipping_address: any;
  order_items: OrderItem[];
}

export default function MyOrdersPage() {
  const [orders, setOrders] = useState<RealOrder[]>([]);
  const [userName, setUserName] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [supportModalOrder, setSupportModalOrder] = useState<string | null>(null);
  const [supportMessage, setSupportMessage] = useState("");
  const [certificateOrder, setCertificateOrder] = useState<RealOrder | null>(null);
  const [previewInvoiceOrder, setPreviewInvoiceOrder] = useState<RealOrder | null>(null);
  const supabase = createClient();

  useEffect(() => {
    async function loadOrders() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", user.id)
          .maybeSingle();

        if (profile?.full_name) {
          setUserName(profile.full_name.split(" ")[0]);
        } else if (user.email) {
          setUserName(user.email.split("@")[0]);
        }

        // 1. Fetch through API endpoint for robust auth linking and server-side data access
        const res = await fetch("/api/account/orders");
        if (res.ok) {
          const json = await res.json();
          if (json.orders && json.orders.length > 0) {
            setOrders(json.orders);
            setExpandedOrderId(json.orders[0].id);
            return;
          }
        }

        // 2. Direct client query fallback
        const { data: userOrders } = await supabase
          .from("orders")
          .select("*, order_items(*)")
          .eq("user_id", user.id)
          .order("placed_at", { ascending: false });

        if (userOrders && userOrders.length > 0) {
          setOrders(userOrders);
          setExpandedOrderId(userOrders[0].id);
        }
      } catch {
        // Fallback
      } finally {
        setLoading(false);
      }
    }

    loadOrders();
  }, [supabase]);

  const getStatusClass = (status: string) => {
    switch (status.toLowerCase()) {
      case "delivered":
        return "bg-[#DCFCE7] text-[#15803D]";
      case "shipped":
      case "out_for_delivery":
        return "bg-[#DBEAFE] text-[#1D4ED8]";
      case "processing":
        return "bg-[#FEF3C7] text-[#92400E]";
      case "new":
        return "bg-[#DBEAFE] text-[#1D4ED8]";
      case "cancelled":
        return "bg-[#FEE2E2] text-[#B91C1C]";
      default:
        return "bg-[#F9F7F3] text-[#736E67]";
    }
  };

  const getStepProgress = (status: string) => {
    const s = status.toLowerCase();
    return [
      { label: "Ordered", completed: true },
      { label: "Packed", completed: ["processing", "shipped", "out_for_delivery", "delivered"].includes(s) },
      { label: "Shipped", completed: ["shipped", "out_for_delivery", "delivered"].includes(s) },
      { label: "Out for Delivery", completed: ["out_for_delivery", "delivered"].includes(s) },
      { label: "Delivered", completed: s === "delivered" },
    ];
  };

  const toggleExpand = (id: string) => {
    setExpandedOrderId(expandedOrderId === id ? null : id);
  };

  const handleDownloadInvoice = (order: RealOrder) => {
    setPreviewInvoiceOrder(order);
  };

  if (loading) {
    return <div className="p-8 text-xs text-[#736E67]">Loading orders...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-medium text-[#181614]">
          My Orders
        </h1>
        <p className="text-xs sm:text-sm text-[#736E67] mt-1">
          {userName ? `Hello, ${userName}` : "Welcome to your audio collection."}
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="bg-[#F9F7F3] rounded-3xl p-10 text-center border border-[#EBE5DB] max-w-lg mx-auto space-y-3">
          <div className="w-12 h-12 rounded-full bg-white border border-[#EBE5DB] flex items-center justify-center mx-auto text-[#736E67]">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <h3 className="text-base font-medium text-[#181614]">No orders placed yet</h3>
          <p className="text-xs text-[#736E67] leading-relaxed">
            Your high-fidelity purchases and order tracking history will be recorded here.
          </p>
          <div className="pt-2">
            <Link
              href="/shop"
              className="h-9 px-5 bg-[#181614] text-white hover:bg-black rounded-full text-xs font-medium inline-flex items-center gap-1.5"
            >
              <span>Explore Audio Gear</span>
              <span className="text-sm">→</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const isExpanded = expandedOrderId === order.id;
            const steps = getStepProgress(order.status);
            const placedDate = new Date(order.placed_at).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            });

            return (
              <div
                key={order.id}
                className="bg-[#F9F7F3] rounded-3xl p-5 sm:p-6 border border-[#EBE5DB] transition-all"
              >
                {/* Accordion Header */}
                <div
                  onClick={() => toggleExpand(order.id)}
                  className="cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-[#181614]">
                          #{order.order_number}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium capitalize ${getStatusClass(
                            order.status
                          )}`}
                        >
                          {order.status.replace("_", " ")}
                        </span>
                      </div>
                      <p className="text-xs text-[#736E67] mt-0.5">
                        Placed on {placedDate}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <span className="text-sm font-semibold text-[#181614]">
                      {formatINR(order.total)}
                    </span>
                    <button
                      className="p-1 rounded-full text-[#736E67] hover:bg-white"
                      aria-label="Toggle details"
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-5 h-5" />
                      ) : (
                        <ChevronDown className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="mt-6 pt-6 border-t border-[#EBE5DB] space-y-6">
                    {/* Stepper Progress */}
                    <div>
                      <p className="text-xs font-medium text-[#736E67] uppercase tracking-wider mb-4">
                        Delivery Progression
                      </p>
                      <div className="grid grid-cols-5 gap-2 text-center text-xs">
                        {steps.map((st, i) => (
                          <div key={st.label} className="flex flex-col items-center">
                            <div
                              className={`w-7 h-7 rounded-full flex items-center justify-center mb-1.5 text-xs font-semibold ${
                                st.completed
                                  ? "bg-[#15803D] text-white"
                                  : "bg-[#EBE5DB] text-[#736E67]"
                              }`}
                            >
                              {st.completed ? <Check className="w-4 h-4" /> : i + 1}
                            </div>
                            <span className="text-[11px] font-medium text-[#181614] leading-tight">
                              {st.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Order Items */}
                    <div>
                      <p className="text-xs font-medium text-[#736E67] uppercase tracking-wider mb-3">
                        Items Purchased
                      </p>
                      <div className="space-y-3">
                        {order.order_items?.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between p-3.5 bg-white rounded-2xl border border-[#EBE5DB]"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 relative rounded-xl overflow-hidden bg-[#F9F7F3] shrink-0 border border-[#EBE5DB]">
                                {item.image_snapshot ? (
                                  <Image
                                    src={item.image_snapshot}
                                    alt={item.name_snapshot}
                                    fill
                                    className="object-contain p-1"
                                  />
                                ) : (
                                  <Package className="w-6 h-6 text-[#9CA3AF] m-auto" />
                                )}
                              </div>
                              <div>
                                <h4 className="text-xs font-medium text-[#181614]">
                                  {item.name_snapshot}
                                </h4>
                                <p className="text-[11px] text-[#736E67]">
                                  Qty: {item.qty}
                                </p>
                              </div>
                            </div>
                            <span className="text-xs font-semibold text-[#181614]">
                              {formatINR(item.unit_price * item.qty)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="pt-2 flex flex-wrap gap-3 justify-end">
                      <button
                        onClick={() => setCertificateOrder(order)}
                        className="h-9 px-4 bg-white border border-[#C9A227] text-[#181614] hover:bg-[#FDFBF7] rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-xs"
                      >
                        <Award className="w-3.5 h-3.5 text-[#C9A227]" />
                        <span>Certificate & Calibration</span>
                      </button>
                      <button
                        onClick={() => handleDownloadInvoice(order)}
                        className="h-9 px-4 bg-[#181614] text-white hover:bg-black rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>View &amp; Print Bill</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Feature 5: Digital Certificate of Authenticity & Calibration Guide Modal */}
      {certificateOrder && (
        <CertificateModal
          order={certificateOrder}
          onClose={() => setCertificateOrder(null)}
        />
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
