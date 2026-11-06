"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { CheckCircle2, Package, ArrowRight, FileText } from "lucide-react";
import { InvoicePreviewModal } from "@/components/invoice/InvoicePreviewModal";

interface Props {
  params: {
    id: string;
  };
}

export default function OrderConfirmationPage({ params }: Props) {
  const orderId = params.id;
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [orderData, setOrderData] = useState<any | null>(null);

  useEffect(() => {
    async function loadOrder() {
      try {
        const res = await fetch(`/api/account/orders`);
        if (res.ok) {
          const json = await res.json();
          const matched = json.orders?.find(
            (o: any) =>
              String(o.order_number) === String(orderId) ||
              String(o.id) === String(orderId)
          );
          if (matched) {
            setOrderData(matched);
            return;
          }
        }
      } catch {
        // Fallback
      }

      // Default representation for instant preview
      setOrderData({
        id: orderId,
        order_number: parseInt(orderId.replace(/\D/g, ""), 10) || 80834,
        placed_at: new Date().toISOString(),
        status: "Confirmed",
        payment_status: "PAID",
      });
    }

    loadOrder();
  }, [orderId]);

  return (
    <div className="max-w-[700px] mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center">
      <div className="w-16 h-16 bg-[#DCFCE7] text-[#15803D] rounded-full flex items-center justify-center mx-auto mb-6">
        <CheckCircle2 className="w-9 h-9 stroke-[2]" />
      </div>

      <h1 className="text-2xl sm:text-3xl font-medium text-[#111111] mb-2">
        Thank You for Your Order!
      </h1>
      <p className="text-sm text-[#4B5563] max-w-md mx-auto mb-6">
        Your order <span className="font-semibold text-[#111111]">#{orderId}</span> has been confirmed. A confirmation receipt and shipment tracking details will be sent to your email.
      </p>

      <div className="p-6 bg-[#F3F4F6] rounded-2xl max-w-sm mx-auto mb-8 text-left space-y-3 text-xs">
        <div className="flex justify-between">
          <span className="text-[#6B7280]">Order Reference</span>
          <span className="font-semibold text-[#111111]">#{orderId}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#6B7280]">Status</span>
          <span className="text-[#15803D] font-medium bg-[#DCFCE7] px-2 py-0.5 rounded-full">Confirmed</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#6B7280]">Estimated Delivery</span>
          <span className="font-medium text-[#111111]">3 – 5 Business Days</span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <button
          onClick={() => setShowInvoiceModal(true)}
          className="w-full sm:w-auto h-11 px-6 bg-[#111111] text-white hover:bg-[#222222] rounded-full text-xs font-medium inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <FileText className="w-4 h-4 stroke-[1.25]" />
          <span>View &amp; Print Tax Invoice</span>
        </button>

        <Link
          href="/account/orders"
          className="w-full sm:w-auto h-11 px-6 bg-white text-[#111111] border border-[#E5E7EB] hover:bg-[#F9FAFB] rounded-full text-xs font-medium inline-flex items-center justify-center gap-2 transition-all"
        >
          <Package className="w-4 h-4 stroke-[1.25]" />
          <span>Track in My Orders</span>
        </Link>

        <Link
          href="/shop"
          className="w-full sm:w-auto h-11 px-6 bg-white text-[#111111] border border-[#E5E7EB] hover:bg-[#F9FAFB] rounded-full text-xs font-medium inline-flex items-center justify-center gap-2 transition-all"
        >
          <span>Continue Shopping</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* In-Page Tax Invoice & Watermark Bill Preview Modal */}
      {showInvoiceModal && orderData && (
        <InvoicePreviewModal
          order={orderData}
          isOpen={showInvoiceModal}
          onClose={() => setShowInvoiceModal(false)}
        />
      )}
    </div>
  );
}
