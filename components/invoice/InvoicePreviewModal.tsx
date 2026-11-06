"use client";

import React, { useRef } from "react";
import { X, Printer, Download, CheckCircle2, ShieldCheck } from "lucide-react";
import { WATERMARK_CONFIG } from "@/lib/constants/watermark";
import { formatINR } from "@/lib/utils/currency";

export interface InvoiceModalProps {
  order: any;
  isOpen: boolean;
  onClose: () => void;
}

export function InvoicePreviewModal({ order, isOpen, onClose }: InvoiceModalProps) {
  const printFrameRef = useRef<HTMLIFrameElement | null>(null);

  if (!isOpen || !order) return null;

  const shippingAddr = (order.shipping_address as any) || {};
  const customerName = shippingAddr.name || order.email?.split("@")[0] || "Valued Customer";
  const customerPhone = shippingAddr.phone || order.phone || "—";
  const line1 = shippingAddr.line1 || "";
  const line2 = shippingAddr.line2 || "";
  const cityStatePin = [
    shippingAddr.city,
    shippingAddr.state,
    shippingAddr.pincode,
  ]
    .filter(Boolean)
    .join(", ");

  const placedDate = order.placed_at
    ? new Date(order.placed_at).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Recent";

  const items = order.order_items || [];
  const watermarkSrc = WATERMARK_CONFIG.dataUri;

  const handlePrint = () => {
    // Print in-page without navigating away or opening new browser tabs
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.src = `/api/orders/${order.order_number || order.id}/invoice`;
    document.body.appendChild(iframe);
    iframe.onload = () => {
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => {
          document.body.removeChild(iframe);
        }, 1500);
      }, 300);
    };
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      {/* Modal Dialog Card */}
      <div className="bg-[#EEF0F3] rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl border border-[#D1D5DB] overflow-hidden my-auto">
        
        {/* Modal Toolbar Header */}
        <div className="bg-[#111111] text-white px-5 sm:px-7 py-3.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold tracking-wide">
              Tax Invoice #VLA-{order.order_number}
            </span>
            <span className="text-[11px] font-medium bg-[#DCFCE7] text-[#15803D] px-2.5 py-0.5 rounded-full capitalize">
              {order.status || "Paid"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="h-8 px-4 bg-white text-[#111111] hover:bg-[#F3F4F6] rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Print or Save as PDF directly in this tab"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-[#222222] text-[#9CA3AF] hover:text-white hover:bg-[#333333] flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="overflow-y-auto p-4 sm:p-6 md:p-8 flex-1">
          {/* A4 Paper Invoice Sheet with Watermark */}
          <div className="bg-white rounded-2xl p-6 sm:p-10 md:p-12 shadow-md border border-[#E5E7EB] relative overflow-hidden max-w-3xl mx-auto">
            
            {/* WATERMARK LAYER (Centered in paper, -25° rotation, non-intercepting) */}
            <div
              className="absolute top-1/2 left-1/2 pointer-events-none select-none z-0 flex items-center justify-center"
              style={{
                transform: `translate(-50%, -50%) rotate(${WATERMARK_CONFIG.rotationDeg}deg)`,
                width: `${WATERMARK_CONFIG.widthPercent}%`,
                maxWidth: `${WATERMARK_CONFIG.maxWidthPx}px`,
                opacity: WATERMARK_CONFIG.opacity,
              }}
              aria-hidden="true"
            >
              <img
                src={watermarkSrc}
                alt=""
                className="w-full h-auto block select-none pointer-events-none"
              />
            </div>

            {/* INVOICE CONTENT LAYER (Above watermark) */}
            <div className="relative z-10 text-[#111111]">
              
              {/* Top Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between border-b-2 border-[#111111] pb-6 mb-6 gap-4">
                <div>
                  <div className="font-serif text-3xl font-normal text-[#C9A227] tracking-[0.25em] leading-none">
                    VIOLA
                  </div>
                  <p className="text-[11px] text-[#6B7280] uppercase tracking-wider mt-1.5">
                    Premium Audio &amp; Acoustic Retail
                  </p>
                </div>

                <div className="text-left sm:text-right text-[11px] text-[#4B5563] leading-relaxed">
                  <div className="font-bold text-[#111111] text-xs">VIOLA AUDIO PVT LTD</div>
                  <div>Acoustic Studio, Bandra West</div>
                  <div>Mumbai, Maharashtra 400050</div>
                  <div>GSTIN: 27AABCU9603R1ZM</div>
                  <div>support@violaaudio.in | +91 98765 43210</div>
                </div>
              </div>

              {/* Title Row */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg sm:text-xl font-bold tracking-wider uppercase text-[#111111]">
                  Tax Invoice
                </h2>
                <span className="text-[10px] font-semibold tracking-wider uppercase bg-[#DCFCE7] text-[#15803D] px-2.5 py-1 rounded-full">
                  Original for Recipient
                </span>
              </div>

              {/* Meta Grid: Billed To & Invoice Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8 text-xs">
                <div className="bg-[#F9FAFB]/90 border border-[#E5E7EB] rounded-xl p-4 leading-relaxed">
                  <div className="text-[10px] font-bold text-[#6B7280] uppercase tracking-wider border-b border-[#E5E7EB] pb-1.5 mb-2.5">
                    Billed &amp; Shipped To
                  </div>
                  <div className="font-semibold text-sm text-[#111111] mb-1">
                    {customerName}
                  </div>
                  {line1 && <div className="text-[#374151]">{line1}</div>}
                  {line2 && <div className="text-[#374151]">{line2}</div>}
                  {cityStatePin && <div className="text-[#374151]">{cityStatePin}</div>}
                  <div className="text-[#4B5563] mt-1.5">
                    <strong>Phone:</strong> {customerPhone}
                  </div>
                  <div className="text-[#4B5563]">
                    <strong>Email:</strong> {order.email || "N/A"}
                  </div>
                </div>

                <div className="bg-[#F9FAFB]/90 border border-[#E5E7EB] rounded-xl p-4 leading-relaxed">
                  <div className="text-[10px] font-bold text-[#6B7280] uppercase tracking-wider border-b border-[#E5E7EB] pb-1.5 mb-2.5">
                    Invoice Details
                  </div>
                  <div className="text-[#374151]">
                    <strong>Invoice No:</strong> VLA-{order.order_number}
                  </div>
                  <div className="text-[#374151]">
                    <strong>Order Ref:</strong> #{order.order_number}
                  </div>
                  <div className="text-[#374151]">
                    <strong>Invoice Date:</strong> {placedDate}
                  </div>
                  <div className="text-[#374151]">
                    <strong>Place of Supply:</strong> Maharashtra (27)
                  </div>
                  <div className="text-[#374151]">
                    <strong>Payment:</strong> {order.payment_method || "Razorpay"} ({order.payment_status?.toUpperCase() || "PAID"})
                  </div>
                </div>
              </div>

              {/* Items Table */}
              <div className="overflow-x-auto mb-8">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#111111] text-white">
                      <th className="py-2.5 px-3 rounded-l-md font-medium text-[11px] uppercase tracking-wider w-10">
                        #
                      </th>
                      <th className="py-2.5 px-3 font-medium text-[11px] uppercase tracking-wider">
                        Description
                      </th>
                      <th className="py-2.5 px-3 font-medium text-[11px] uppercase tracking-wider">
                        SKU
                      </th>
                      <th className="py-2.5 px-3 font-medium text-[11px] uppercase tracking-wider text-right w-16">
                        Qty
                      </th>
                      <th className="py-2.5 px-3 font-medium text-[11px] uppercase tracking-wider text-right w-28">
                        Unit Price
                      </th>
                      <th className="py-2.5 px-3 rounded-r-md font-medium text-[11px] uppercase tracking-wider text-right w-32">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {items.map((item: any, idx: number) => (
                      <tr key={item.id || idx}>
                        <td className="py-3 px-3 text-[#6B7280]">{idx + 1}</td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-[#111111]">
                            {item.name_snapshot}
                          </div>
                          {item.variant_label && (
                            <div className="text-[11px] text-[#6B7280]">
                              Variant: {item.variant_label}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 font-mono text-[11px] text-[#6B7280]">
                          {item.sku_snapshot || "VLA-SKU"}
                        </td>
                        <td className="py-3 px-3 text-right text-[#111111]">{item.qty}</td>
                        <td className="py-3 px-3 text-right text-[#111111]">
                          {formatINR(Number(item.unit_price))}
                        </td>
                        <td className="py-3 px-3 text-right font-semibold text-[#111111]">
                          {formatINR(Number(item.unit_price) * item.qty)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals Summary */}
              <div className="flex justify-end mb-8">
                <div className="w-full sm:w-72 bg-[#F9FAFB]/90 border border-[#E5E7EB] rounded-xl p-4 text-xs space-y-2">
                  <div className="flex justify-between text-[#4B5563]">
                    <span>Subtotal</span>
                    <span>{formatINR(order.subtotal || order.total)}</span>
                  </div>
                  <div className="flex justify-between text-[#4B5563]">
                    <span>Shipping Fee</span>
                    <span>{order.shipping_fee > 0 ? formatINR(order.shipping_fee) : "FREE"}</span>
                  </div>
                  <div className="flex justify-between text-[#4B5563]">
                    <span>GST Included (18%)</span>
                    <span>{formatINR(Math.round((Number(order.total) * 18) / 118))}</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-[#111111] border-t border-[#111111] pt-2 mt-1">
                    <span>Total Paid</span>
                    <span>{formatINR(order.total)}</span>
                  </div>
                </div>
              </div>

              {/* Footer Declaration */}
              <div className="border-t border-[#E5E7EB] pt-5 text-center text-[10px] text-[#9CA3AF] leading-relaxed">
                <p className="mb-0.5">This is a computer-generated tax invoice. Authorized signatory not required.</p>
                <p>VIOLA Audio • Registered Under Central Goods and Services Tax Act 2017</p>
              </div>

            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

