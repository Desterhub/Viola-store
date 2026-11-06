"use client";

import React, { useRef } from "react";
import { X, Printer, ShieldCheck } from "lucide-react";
import { WATERMARK_CONFIG } from "@/lib/constants/watermark";
import { formatINR, numberToWordsINR } from "@/lib/utils/currency";

export interface InvoiceModalProps {
  order: any;
  isOpen: boolean;
  onClose: () => void;
}

export function InvoicePreviewModal({ order, isOpen, onClose }: InvoiceModalProps) {
  if (!isOpen || !order) return null;

  const shippingAddr = (order.shipping_address as any) || {};
  const customerName = shippingAddr.name || order.email?.split("@")[0] || "Valued Customer";
  const customerPhone = shippingAddr.phone || order.phone || "—";
  const line1 = shippingAddr.line1 || "";
  const line2 = shippingAddr.line2 || "";
  const city = shippingAddr.city || "";
  const state = shippingAddr.state || "Maharashtra";
  const pincode = shippingAddr.pincode || "";

  const addressLines = [line1, line2].filter(Boolean);
  const cityStatePin = [city, state, pincode ? `PIN: ${pincode}` : ""].filter(Boolean).join(", ");

  const placedDate = order.placed_at
    ? new Date(order.placed_at).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "Recent";

  const items = order.order_items || [];
  const totalAmount = Number(order.total) || 0;

  // Compute GST item breakdown (18% inclusive GST = 9% CGST + 9% SGST)
  let totalTaxable = 0;
  let totalCgst = 0;
  let totalSgst = 0;

  const computedItems = items.map((item: any, idx: number) => {
    const qty = Number(item.qty) || 1;
    const unitPrice = Number(item.unit_price) || 0;
    const lineTotal = qty * unitPrice;
    const taxableValue = Math.round((lineTotal * 100) / 118);
    const taxAmount = lineTotal - taxableValue;
    const cgst = Math.round(taxAmount / 2);
    const sgst = taxAmount - cgst;

    totalTaxable += taxableValue;
    totalCgst += cgst;
    totalSgst += sgst;

    // Determine HSN code based on item name/category
    const nameLower = (item.name_snapshot || "").toLowerCase();
    const hsnCode = nameLower.includes("turntable") ? "8519" : "8518";

    return {
      ...item,
      qty,
      unitPrice,
      lineTotal,
      taxableValue,
      cgst,
      sgst,
      hsnCode,
    };
  });

  const totalGst = totalCgst + totalSgst;
  const watermarkSrc = WATERMARK_CONFIG.dataUri;
  const amountInWords = numberToWordsINR(totalAmount);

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
              {order.payment_status?.toUpperCase() || "PAID"}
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
        <div className="overflow-y-auto p-3 sm:p-6 md:p-8 flex-1">
          {/* Authentic A4 Paper GST Tax Invoice Sheet */}
          <div className="bg-white rounded-xl p-5 sm:p-8 md:p-10 shadow-lg border border-[#D1D5DB] relative overflow-hidden max-w-[820px] mx-auto text-[#111111]">
            
            {/* WATERMARK LAYER (Straight Horizontal, Increased Opacity, Vibrant Logo Colors) */}
            <div
              className="absolute top-1/2 left-1/2 pointer-events-none select-none z-0 flex items-center justify-center"
              style={{
                transform: "translate(-50%, -50%) rotate(0deg)",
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

            {/* INVOICE CONTENT LAYER (Above watermark, structured & aligned) */}
            <div className="relative z-10 text-[11px] sm:text-xs">
              
              {/* Top Header: Company Identity & Tax Invoice Title */}
              <div className="border border-[#111111] rounded-t-lg bg-[#FAF9F6] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div>
                    <div className="font-serif text-2xl sm:text-3xl font-medium text-[#C9A227] tracking-[0.22em] leading-none">
                      VIOLA
                    </div>
                    <div className="text-[10px] text-[#6B7280] uppercase tracking-wider mt-1">
                      Premium Audio &amp; Acoustic Retail
                    </div>
                  </div>
                </div>

                <div className="text-center sm:text-right">
                  <div className="text-lg sm:text-xl font-bold uppercase tracking-wider text-[#111111]">
                    TAX INVOICE
                  </div>
                  <div className="text-[10px] text-[#6B7280] font-medium tracking-wide">
                    (Issued under Rule 46 of CGST Rules, 2017)
                  </div>
                  <div className="text-[10px] font-semibold text-[#15803D] uppercase tracking-wider mt-0.5">
                    Original for Recipient
                  </div>
                </div>
              </div>

              {/* Company Registered Info Bar */}
              <div className="border-x border-b border-[#111111] bg-white p-3 text-[10px] text-[#4B5563] grid grid-cols-1 sm:grid-cols-2 gap-2 border-t-0">
                <div>
                  <strong className="text-[#111111] font-semibold text-[11px]">VIOLA AUDIO PRIVATE LIMITED</strong><br />
                  Acoustic Studio, Bandra West, Mumbai, Maharashtra 400050<br />
                  CIN: U32109MH2023PTC401829 | support@violaaudio.in | +91 98765 43210
                </div>
                <div className="sm:text-right">
                  <strong className="text-[#111111]">GSTIN: 27AABCU9603R1ZM</strong><br />
                  PAN: AABCU9603R | State: Maharashtra (Code: 27)<br />
                  Website: www.violaaudio.in
                </div>
              </div>

              {/* 2-Column Meta Grid: Receiver & Invoice Details */}
              <div className="border-x border-b border-[#111111] grid grid-cols-1 sm:grid-cols-2 text-xs divide-y sm:divide-y-0 sm:divide-x divide-[#111111]">
                {/* Left: Billed & Shipped To */}
                <div className="p-3.5 space-y-1">
                  <div className="text-[10px] font-bold text-[#6B7280] uppercase tracking-wider border-b border-[#E5E7EB] pb-1 mb-1.5">
                    Details of Receiver (Billed &amp; Shipped To)
                  </div>
                  <div className="font-bold text-sm text-[#111111]">{customerName}</div>
                  {addressLines.map((line, i) => (
                    <div key={i} className="text-[#374151] leading-tight">{line}</div>
                  ))}
                  <div className="text-[#374151] font-medium">{cityStatePin}</div>
                  <div className="text-[#4B5563] pt-1">
                    <strong>Phone:</strong> {customerPhone} &nbsp;|&nbsp; <strong>Email:</strong> {order.email || "N/A"}
                  </div>
                  <div className="text-[#4B5563]">
                    <strong>State &amp; Code:</strong> {state} (Code: 27) &nbsp;|&nbsp; <strong>GSTIN:</strong> Unregistered
                  </div>
                </div>

                {/* Right: Invoice Meta */}
                <div className="p-3.5 space-y-1">
                  <div className="text-[10px] font-bold text-[#6B7280] uppercase tracking-wider border-b border-[#E5E7EB] pb-1 mb-1.5">
                    Tax Invoice &amp; Transport Details
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-[11px]">
                    <span className="text-[#6B7280]">Invoice Number:</span>
                    <strong className="text-[#111111] font-mono text-xs">VLA-{order.order_number}</strong>

                    <span className="text-[#6B7280]">Invoice Date:</span>
                    <span className="text-[#111111] font-medium">{placedDate}</span>

                    <span className="text-[#6B7280]">Order Reference:</span>
                    <span className="text-[#111111] font-semibold">#{order.order_number}</span>

                    <span className="text-[#6B7280]">Place of Supply:</span>
                    <span className="text-[#111111] font-medium">Maharashtra (27)</span>

                    <span className="text-[#6B7280]">Reverse Charge:</span>
                    <span className="text-[#111111] font-medium">No</span>

                    <span className="text-[#6B7280]">Payment Method:</span>
                    <span className="text-[#111111] font-medium uppercase">{order.payment_method || "Online"}</span>

                    <span className="text-[#6B7280]">Payment Status:</span>
                    <span className="text-[#15803D] font-bold uppercase">{order.payment_status || "PAID"}</span>
                  </div>
                </div>
              </div>

              {/* Items Table with Full GST Structure */}
              <div className="border-x border-b border-[#111111] overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#111111] text-white text-[10px] uppercase tracking-wider">
                      <th className="py-2 px-2.5 text-center w-8 border-r border-[#374151]">#</th>
                      <th className="py-2 px-3 border-r border-[#374151]">Description of Goods</th>
                      <th className="py-2 px-2.5 text-center w-14 border-r border-[#374151]">HSN</th>
                      <th className="py-2 px-2 text-center w-10 border-r border-[#374151]">Qty</th>
                      <th className="py-2 px-3 text-right w-24 border-r border-[#374151]">Rate (₹)</th>
                      <th className="py-2 px-3 text-right w-24 border-r border-[#374151]">Taxable (₹)</th>
                      <th className="py-2 px-2.5 text-right w-20 border-r border-[#374151]">CGST (9%)</th>
                      <th className="py-2 px-2.5 text-right w-20 border-r border-[#374151]">SGST (9%)</th>
                      <th className="py-2 px-3 text-right w-24">Total (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB] text-[11px]">
                    {computedItems.map((item: any, idx: number) => (
                      <tr key={item.id || idx} className="hover:bg-[#F9FAFB]/70">
                        <td className="py-2.5 px-2.5 text-center text-[#6B7280] border-r border-[#E5E7EB]">{idx + 1}</td>
                        <td className="py-2.5 px-3 border-r border-[#E5E7EB]">
                          <div className="font-semibold text-[#111111]">{item.name_snapshot}</div>
                          <div className="text-[10px] text-[#6B7280] font-mono">
                            SKU: {item.sku_snapshot || "VLA-SKU"}
                            {item.variant_label ? ` | Variant: ${item.variant_label}` : ""}
                          </div>
                        </td>
                        <td className="py-2.5 px-2.5 text-center text-[#4B5563] font-mono border-r border-[#E5E7EB]">{item.hsnCode}</td>
                        <td className="py-2.5 px-2 text-center text-[#111111] font-semibold border-r border-[#E5E7EB]">{item.qty}</td>
                        <td className="py-2.5 px-3 text-right text-[#374151] border-r border-[#E5E7EB]">
                          {formatINR(item.unitPrice)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-[#111111] font-medium border-r border-[#E5E7EB]">
                          {formatINR(item.taxableValue)}
                        </td>
                        <td className="py-2.5 px-2.5 text-right text-[#4B5563] border-r border-[#E5E7EB]">
                          {formatINR(item.cgst)}
                        </td>
                        <td className="py-2.5 px-2.5 text-right text-[#4B5563] border-r border-[#E5E7EB]">
                          {formatINR(item.sgst)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-[#111111]">
                          {formatINR(item.lineTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#FAF9F6] font-semibold border-t-2 border-[#111111] text-[11px]">
                      <td colSpan={3} className="py-2 px-3 text-right uppercase tracking-wider text-[#4B5563] border-r border-[#E5E7EB]">
                        Total Items: {computedItems.length}
                      </td>
                      <td className="py-2 px-2 text-center text-[#111111] border-r border-[#E5E7EB]">
                        {computedItems.reduce((s: number, i: any) => s + i.qty, 0)}
                      </td>
                      <td className="py-2 px-3 border-r border-[#E5E7EB]"></td>
                      <td className="py-2 px-3 text-right text-[#111111] border-r border-[#E5E7EB]">
                        {formatINR(totalTaxable)}
                      </td>
                      <td className="py-2 px-2.5 text-right text-[#111111] border-r border-[#E5E7EB]">
                        {formatINR(totalCgst)}
                      </td>
                      <td className="py-2 px-2.5 text-right text-[#111111] border-r border-[#E5E7EB]">
                        {formatINR(totalSgst)}
                      </td>
                      <td className="py-2 px-3 text-right text-[#111111] font-bold">
                        {formatINR(totalAmount)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Dedicated GST Tax Summary Breakdown */}
              <div className="border-x border-b border-[#111111] p-3 bg-[#F9FAFB]/90 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#4B5563] mb-1.5">
                    GST Tax Breakdown (Intra-State: Maharashtra 27)
                  </div>
                  <table className="w-full text-[10px] border border-[#E5E7EB] bg-white">
                    <thead>
                      <tr className="bg-[#E5E7EB] text-[#111111]">
                        <th className="py-1 px-1.5 text-left">HSN/SAC</th>
                        <th className="py-1 px-1.5 text-right">Taxable Amt</th>
                        <th className="py-1 px-1.5 text-right">CGST (9%)</th>
                        <th className="py-1 px-1.5 text-right">SGST (9%)</th>
                        <th className="py-1 px-1.5 text-right">Total Tax</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="py-1 px-1.5 font-mono">8518/8519</td>
                        <td className="py-1 px-1.5 text-right">{formatINR(totalTaxable)}</td>
                        <td className="py-1 px-1.5 text-right">{formatINR(totalCgst)}</td>
                        <td className="py-1 px-1.5 text-right">{formatINR(totalSgst)}</td>
                        <td className="py-1 px-1.5 text-right font-semibold">{formatINR(totalGst)}</td>
                      </tr>
                    </tbody>
                  </table>
                  <div className="text-[10px] text-[#6B7280] italic mt-2">
                    <strong>Amount in Words:</strong><br />
                    <span className="font-medium text-[#111111] not-italic">{amountInWords}</span>
                  </div>
                </div>

                {/* Final Totals Card */}
                <div className="sm:border-l sm:border-[#111111] sm:pl-4 space-y-1 text-xs">
                  <div className="flex justify-between text-[#4B5563]">
                    <span>Total Taxable Value</span>
                    <span className="font-medium text-[#111111]">{formatINR(totalTaxable)}</span>
                  </div>
                  <div className="flex justify-between text-[#4B5563]">
                    <span>Central GST (CGST @ 9%)</span>
                    <span className="font-medium text-[#111111]">{formatINR(totalCgst)}</span>
                  </div>
                  <div className="flex justify-between text-[#4B5563]">
                    <span>State GST (SGST @ 9%)</span>
                    <span className="font-medium text-[#111111]">{formatINR(totalSgst)}</span>
                  </div>
                  <div className="flex justify-between text-[#4B5563]">
                    <span>Shipping &amp; Insurance</span>
                    <span className="font-semibold text-[#15803D]">FREE</span>
                  </div>
                  <div className="border-t-2 border-[#111111] pt-1.5 mt-1 flex justify-between font-bold text-sm text-[#111111]">
                    <span>Grand Total (INR)</span>
                    <span className="text-[#111111]">{formatINR(totalAmount)}</span>
                  </div>
                </div>
              </div>

              {/* Bottom Terms & Authorized Signatory Block */}
              <div className="border-x border-b border-[#111111] rounded-b-lg p-3.5 bg-white grid grid-cols-1 sm:grid-cols-2 gap-4 text-[10px] leading-relaxed">
                <div>
                  <div className="font-bold text-[#111111] uppercase tracking-wider mb-1">
                    Declaration &amp; Warranty Terms:
                  </div>
                  <p className="text-[#4B5563] mb-1">
                    1. We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.
                  </p>
                  <p className="text-[#4B5563]">
                    2. All items covered by 1-Year Official Brand Warranty. Goods once sold are subject to VIOLA terms of service.
                  </p>
                </div>

                <div className="text-center sm:text-right flex flex-col justify-between items-center sm:items-end">
                  <div className="text-[11px] font-bold text-[#111111]">
                    For VIOLA AUDIO PRIVATE LIMITED
                  </div>
                  <div className="my-2 border border-dashed border-[#9CA3AF] px-6 py-2 rounded bg-[#FAF9F6] text-center">
                    <span className="text-[10px] text-[#15803D] font-bold tracking-wider uppercase block">
                      ✔ Digitally Signed
                    </span>
                    <span className="text-[9px] text-[#6B7280]">
                      Authorised Signatory
                    </span>
                  </div>
                  <div className="text-[9px] text-[#9CA3AF]">
                    This is a computer-generated tax invoice. No physical signature required.
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
