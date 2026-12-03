"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronDown,
  ChevronUp,
  Download,
  Check,
  ShoppingBag,
  Package,
  Award,
  Truck,
  MapPin,
  PackageCheck,
  Box,
} from "lucide-react";
import { formatINR } from "@/lib/utils/currency";
import { createClient } from "@/lib/supabase/client";
import { CertificateModal } from "@/components/account/CertificateModal";
import { InvoicePreviewModal } from "@/components/invoice/InvoicePreviewModal";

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
  const [certificateOrder, setCertificateOrder] = useState<RealOrder | null>(null);
  const [previewInvoiceOrder, setPreviewInvoiceOrder] = useState<RealOrder | null>(null);
  const supabase = createClient();

  useEffect(() => {
    async function loadOrders() {
      try {
        let currentUserId: string | null = null;
        let currentUserEmail: string | null = null;
        try {
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            currentUserId = user.id;
            currentUserEmail = user.email?.toLowerCase() || null;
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
          }
        } catch {
          // Check fallback session below
        }

        if (!currentUserId) {
          const sessionRes = await fetch("/api/auth/session", { cache: "no-store" });
          if (sessionRes.ok) {
            const sessionJson = await sessionRes.json();
            if (sessionJson?.authenticated && sessionJson?.user) {
              currentUserId = sessionJson.user.id;
              currentUserEmail = sessionJson.user.email?.toLowerCase() || null;
              const fallbackName = sessionJson.profile?.full_name || sessionJson.user.email || "";
              setUserName(String(fallbackName).split(" ")[0]);
            }
          }
        }

        if (!currentUserId) return;

        // 1. Fetch strictly scoped user orders from server API
        const res = await fetch("/api/account/orders", { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          const serverOrders = Array.isArray(json.orders) ? json.orders : [];
          setOrders(serverOrders);
          if (serverOrders.length > 0) {
            setExpandedOrderId(serverOrders[0].id);
          }
          return;
        }

        // 2. Direct client query fallback (also verify email match)
        const { data: userOrders } = await supabase
          .from("orders")
          .select("*, order_items(*)")
          .eq("user_id", currentUserId)
          .order("placed_at", { ascending: false });

        const scopedFallback = (userOrders || []).filter((o: any) => {
          const oEmail = (o.email || "").trim().toLowerCase();
          return !currentUserEmail || !oEmail || oEmail === currentUserEmail;
        });

        if (scopedFallback.length > 0) {
          setOrders(scopedFallback);
          setExpandedOrderId(scopedFallback[0].id);
        }
      } catch {
        // Fallback
      } finally {
        setLoading(false);
      }
    }

    loadOrders();
  }, [supabase]);

  const toggleExpand = (id: string) => {
    setExpandedOrderId(expandedOrderId === id ? null : id);
  };

  /**
   * 5-Stage Delivery Progression mapping
   * 1. Ordered
   * 2. Packed
   * 3. Shipped
   * 4. Out for Delivery
   * 5. Delivered
   */
  const getDeliveryStages = (status: string) => {
    const s = (status || "").toLowerCase();

    // Map internal statuses to 0-4 stage index
    let currentStageIndex = 0;
    if (s === "processing" || s === "packed") currentStageIndex = 1;
    else if (s === "shipped") currentStageIndex = 2;
    else if (s === "out_for_delivery") currentStageIndex = 3;
    else if (s === "delivered") currentStageIndex = 4;

    const stages = [
      { id: 1, label: "Ordered", icon: Box },
      { id: 2, label: "Packed", icon: Package },
      { id: 3, label: "Shipped", icon: Truck },
      { id: 4, label: "Out for Delivery", icon: MapPin },
      { id: 5, label: "Delivered", icon: PackageCheck },
    ];

    return {
      currentStageIndex,
      stages: stages.map((stage, idx) => ({
        ...stage,
        isCompleted: idx < currentStageIndex,
        isCurrent: idx === currentStageIndex,
      })),
    };
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-xs text-[#82736C]">
        Loading your orders...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-serif text-[#1C1614] tracking-tight">
          My Orders
        </h1>
        <p className="text-xs sm:text-sm text-[#82736C] mt-1">
          {userName ? `Hello, ${userName}` : "Your high-fidelity audio collection orders."}
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="bg-[#FAF6F0] rounded-[20px] p-10 text-center border border-[#EBE3D5] max-w-lg mx-auto space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-white border border-[#EBE3D5] flex items-center justify-center mx-auto text-[#82736C]">
            <ShoppingBag className="w-5 h-5 text-[#581825]" />
          </div>
          <h3 className="text-base font-serif font-medium text-[#1C1614]">No orders placed yet</h3>
          <p className="text-xs text-[#82736C] leading-relaxed">
            Your high-fidelity purchases and order tracking history will be recorded here.
          </p>
          <div className="pt-2">
            <Link
              href="/shop"
              className="h-10 px-6 bg-[#581825] text-white hover:bg-[#46121C] rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all shadow-sm"
            >
              <span>Explore Audio Gear</span>
              <span className="text-sm">→</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const isExpanded = expandedOrderId === order.id;
            const { currentStageIndex, stages } = getDeliveryStages(order.status);
            const placedDate = new Date(order.placed_at).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            });

            // Progress bar width percentage
            const progressPercent = (currentStageIndex / (stages.length - 1)) * 100;

            return (
              <div
                key={order.id}
                className="bg-[#FAF6F0] rounded-[20px] border border-[#EAE2D5] overflow-hidden shadow-[0_4px_20px_-2px_rgba(45,24,16,0.06)] transition-all duration-200"
              >
                {/* 2. ORDER HEADER (Deep Burgundy & Wine Red with Wave Detailing) */}
                <div
                  onClick={() => toggleExpand(order.id)}
                  className="bg-[#581825] p-5 sm:p-6 text-white cursor-pointer relative overflow-hidden select-none"
                >
                  {/* Subtle Decorative Wave Background Detailing */}
                  <svg
                    className="absolute right-0 top-0 bottom-0 h-full w-auto opacity-20 pointer-events-none"
                    viewBox="0 0 500 120"
                    fill="none"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M0,70 Q125,10 250,70 T500,70"
                      stroke="#E6C875"
                      strokeWidth="1.25"
                      fill="none"
                    />
                    <path
                      d="M0,90 Q125,35 250,90 T500,90"
                      stroke="#FFFFFF"
                      strokeWidth="0.8"
                      fill="none"
                    />
                    <path
                      d="M0,110 Q125,60 250,110 T500,110"
                      stroke="#E6C875"
                      strokeWidth="0.5"
                      fill="none"
                    />
                  </svg>

                  <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    {/* Left: Package Icon + Order Number + Status Badge + Placed Date */}
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-xl border border-white/20 bg-white/10 flex items-center justify-center text-white shrink-0 shadow-inner">
                        <Package className="w-5 h-5 stroke-[1.5]" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-serif font-medium text-lg sm:text-xl text-white tracking-wide">
                            Order #{order.order_number}
                          </span>
                          <span className="bg-[#FDFBF7] text-[#581825] px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wider uppercase shadow-xs">
                            {order.status?.replace("_", " ") || "New"}
                          </span>
                        </div>
                        <p className="text-white/80 text-xs mt-0.5 font-normal tracking-wide">
                          Placed on {placedDate}
                        </p>
                      </div>
                    </div>

                    {/* Right: Total Amount in INR + Expand/Collapse Chevron */}
                    <div className="flex items-center justify-between sm:justify-end gap-3 self-end sm:self-center">
                      <span className="text-lg sm:text-xl font-medium text-white tracking-wide font-serif">
                        {formatINR(order.total)}
                      </span>
                      <button
                        type="button"
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white/90 hover:text-white hover:bg-white/10 transition-colors"
                        aria-label="Toggle order details"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-5 h-5" strokeWidth={2} />
                        ) : (
                          <ChevronDown className="w-5 h-5" strokeWidth={2} />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* EXPANDED CONTENT (Soft Ivory Body) */}
                {isExpanded && (
                  <div className="p-6 sm:p-8 space-y-7 animate-in fade-in duration-200">
                    
                    {/* 3. DELIVERY PROGRESSION */}
                    <div>
                      <div className="flex items-center gap-2 mb-5">
                        <Truck className="w-4 h-4 text-[#581825]" strokeWidth={1.5} />
                        <h3 className="font-serif text-sm font-semibold text-[#1C1614] tracking-wide">
                          Delivery Progression
                        </h3>
                      </div>

                      {/* 5-Stage Stepper Component */}
                      <div className="relative px-2 sm:px-6">
                        {/* Background Base Line */}
                        <div className="absolute top-5 left-8 right-8 h-[2px] bg-[#E2D8CA] -z-0" />
                        
                        {/* Active Progress Line */}
                        <div
                          className="absolute top-5 left-8 h-[2px] bg-[#581825] -z-0 transition-all duration-300"
                          style={{
                            width: `calc(${progressPercent}% * (100% - 4rem) / 100)`,
                          }}
                        />

                        {/* 5 Stage Nodes */}
                        <div className="relative flex justify-between items-start z-10">
                          {stages.map((stage) => {
                            const IconComponent = stage.icon;
                            const isDone = stage.isCompleted;
                            const isCurrent = stage.isCurrent;

                            return (
                              <div
                                key={stage.id}
                                className="flex flex-col items-center flex-1"
                              >
                                {/* Circle Node */}
                                <div
                                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                                    isDone
                                      ? "bg-[#581825] text-white shadow-xs"
                                      : isCurrent
                                      ? "bg-[#581825] text-white ring-4 ring-[#581825]/20 shadow-xs"
                                      : "bg-[#F0EAE1] text-[#8C7D73] border border-[#E2D8CA]"
                                  }`}
                                >
                                  {isDone ? (
                                    <Check className="w-4 h-4 stroke-[2.5]" />
                                  ) : isCurrent ? (
                                    <IconComponent className="w-4 h-4 stroke-[2]" />
                                  ) : (
                                    <IconComponent className="w-4 h-4 stroke-[1.5]" />
                                  )}
                                </div>

                                {/* Stage Label */}
                                <span
                                  className={`text-xs mt-2 text-center tracking-tight leading-tight ${
                                    isDone || isCurrent
                                      ? "font-semibold text-[#1C1614]"
                                      : "font-normal text-[#8C7D73]"
                                  }`}
                                >
                                  {stage.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* 4. ITEMS PURCHASED */}
                    <div>
                      <div className="flex items-center gap-2 mb-3.5">
                        <ShoppingBag className="w-4 h-4 text-[#581825]" strokeWidth={1.5} />
                        <h3 className="font-serif text-sm font-semibold text-[#1C1614] tracking-wide">
                          Items Purchased
                        </h3>
                      </div>

                      {/* Stacked Product Cards */}
                      <div className="space-y-3">
                        {order.order_items?.map((item) => (
                          <div
                            key={item.id}
                            className="bg-[#FDFBF7] border border-[#EBE3D5] rounded-xl p-4 sm:p-5 flex items-center justify-between gap-4 transition-all hover:border-[#D8CEBF]"
                          >
                            <div className="flex items-center gap-4 min-w-0">
                              {/* Product Thumbnail (Aspect Ratio Preserved, Never Stretched) */}
                              <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white rounded-xl overflow-hidden shrink-0 border border-[#EBE3D5] p-2 flex items-center justify-center relative">
                                {item.image_snapshot ? (
                                  <Image
                                    src={item.image_snapshot}
                                    alt={item.name_snapshot}
                                    fill
                                    className="object-contain p-1"
                                    sizes="80px"
                                  />
                                ) : (
                                  <Package className="w-7 h-7 text-[#8C7D73]" />
                                )}
                              </div>

                              {/* Product Details */}
                              <div className="min-w-0">
                                <h4 className="text-sm sm:text-base font-serif font-medium text-[#1C1614] leading-snug line-clamp-1">
                                  {item.name_snapshot}
                                </h4>
                                <div className="text-xs text-[#82736C] mt-1 space-x-2">
                                  <span>Qty: {item.qty}</span>
                                  {item.variant_label && (
                                    <>
                                      <span>•</span>
                                      <span>Variant: {item.variant_label}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Item Total Price */}
                            <div className="text-right shrink-0">
                              <span className="text-sm sm:text-base font-semibold text-[#1C1614] font-serif">
                                {formatINR(item.unit_price * item.qty)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 5. ORDER ACTIONS */}
                    <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
                      {/* Secondary Action: Certificate & Calibration (Burgundy Outline Pill) */}
                      <button
                        type="button"
                        onClick={() => setCertificateOrder(order)}
                        className="h-10 px-5 rounded-full border border-[#581825] text-[#581825] bg-transparent hover:bg-[#581825]/5 text-xs font-semibold inline-flex items-center gap-2 transition-all cursor-pointer"
                      >
                        <Award className="w-4 h-4 text-[#581825] stroke-[1.5]" />
                        <span>Certificate &amp; Calibration</span>
                      </button>

                      {/* Primary Action: View & Print Bill (Solid Burgundy Pill) */}
                      <button
                        type="button"
                        onClick={() => setPreviewInvoiceOrder(order)}
                        className="h-10 px-6 rounded-full bg-[#581825] text-white hover:bg-[#46121C] text-xs font-semibold inline-flex items-center gap-2 transition-all shadow-sm cursor-pointer"
                      >
                        <Download className="w-4 h-4 text-white stroke-[1.5]" />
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

      {/* Digital Certificate of Authenticity & Calibration Guide Modal */}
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
