"use client";

import React, { useState, useEffect } from "react";
import { X, Printer, ShieldCheck, Award } from "lucide-react";
import { WATERMARK_CONFIG } from "@/lib/constants/watermark";
import { formatINR, numberToWordsINR } from "@/lib/utils/currency";
import { DEFAULT_INVOICE_CONFIG, InvoiceCustomizationConfig } from "@/lib/constants/invoiceConfig";

export interface InvoiceModalProps {
  order: any;
  isOpen: boolean;
  onClose: () => void;
  customConfig?: InvoiceCustomizationConfig;
}

export function InvoicePreviewModal({ order, isOpen, onClose, customConfig }: InvoiceModalProps) {
  const [config, setConfig] = useState<InvoiceCustomizationConfig>(customConfig || DEFAULT_INVOICE_CONFIG);

  useEffect(() => {
    if (customConfig) {
      setConfig(customConfig);
      return;
    }

    // Try localStorage cache first for instant synchronous render
    try {
      const cached = localStorage.getItem("viola_invoice_config");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === "object") {
          setConfig((prev) => ({
            ...prev,
            ...parsed,
            company: { ...prev.company, ...(parsed.company || {}) },
            watermark: { ...prev.watermark, ...(parsed.watermark || {}) },
            signature: { ...prev.signature, ...(parsed.signature || {}) },
            bankDetails: { ...prev.bankDetails, ...(parsed.bankDetails || {}) },
          }));
        }
      }
    } catch {}

    // Fetch live admin customization settings
    async function loadSettings() {
      try {
        const res = await fetch("/api/admin/settings/invoice");
        if (res.ok) {
          const json = await res.json();
          if (json.config) setConfig(json.config);
        }
      } catch {
        // Fallback to default
      }
    }
    loadSettings();
  }, [customConfig]);

  if (!isOpen || !order) return null;

  const shippingAddr = (order.shipping_address as any) || {};
  const customerName = shippingAddr.name || order.email?.split("@")[0] || "Valued Customer";
  const customerPhone = shippingAddr.phone || order.phone || "—";
  const line1 = shippingAddr.line1 || "";
  const line2 = shippingAddr.line2 || "";
  const city = shippingAddr.city || "Mumbai";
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

  // Watermark positioning calculation
  const watermarkOpacity = config.watermark.enabled ? config.watermark.opacity : 0;
  const watermarkWidth = config.watermark.widthPercent || 54;
  let watermarkTopPercent = "50%";
  if (config.watermark.topPercent !== undefined && config.watermark.topPercent !== null) {
    watermarkTopPercent = `${config.watermark.topPercent}%`;
  } else if (config.watermark.verticalPosition === "top") {
    watermarkTopPercent = "35%";
  } else if (config.watermark.verticalPosition === "lower") {
    watermarkTopPercent = "65%";
  }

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
      <div className="bg-[#EEF0F3] rounded-3xl w-full max-w-4xl max-h-[94vh] flex flex-col shadow-2xl border border-[#D1D5DB] overflow-hidden my-auto">
        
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
              className="h-8 px-4 bg-white text-[#111111] hover:bg-[#F3F4F6] rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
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
          {/* Authentic A4 Paper GST Tax Invoice Sheet (Full Page Coverage, min-h-[1020px]) */}
          <div className="bg-white rounded-xl p-5 sm:p-7 md:p-9 shadow-lg border-2 border-[#111111] relative overflow-hidden max-w-[820px] min-h-[1020px] mx-auto text-[#111111] flex flex-col justify-between">
            
            {/* WATERMARK LAYER (Straight Horizontal, 32% Opacity, Vibrant Original Magenta & Charcoal Colors) */}
            <div
              className="absolute left-1/2 pointer-events-none select-none z-0 flex items-center justify-center transition-all"
              style={{
                top: watermarkTopPercent,
                transform: "translate(-50%, -50%) rotate(0deg)",
                width: `${watermarkWidth}%`,
                maxWidth: "560px",
                opacity: watermarkOpacity,
              }}
              aria-hidden="true"
            >
              <img
                src={watermarkSrc}
                alt=""
                className="w-full h-auto block select-none pointer-events-none"
              />
            </div>

            {/* INVOICE CONTENT LAYER (Structured, translucent surfaces so watermark shines through unobstructed) */}
            <div className="relative z-10 flex-1 flex flex-col justify-between text-[11px] sm:text-xs">
              
              {/* Top Section: Header, Seller Info & Meta */}
              <div>
                {/* 1. Header Box */}
                <div className="border border-[#111111] rounded-t-lg bg-[#FAF9F6]/85 backdrop-blur-[1px] p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-serif text-2xl sm:text-3xl font-medium text-[#C9A227] tracking-[0.22em] leading-none">
                      {config.company.companyName}
                    </div>
                    <div className="text-[10px] text-[#6B7280] uppercase tracking-wider mt-1">
                      {config.company.tagline}
                    </div>
                  </div>

                  <div className="text-left sm:text-right">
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

                {/* 2. Seller Info Strip */}
                <div className="border-x border-b border-[#111111] bg-white/70 p-3 text-[10.5px] text-[#4B5563] grid grid-cols-1 sm:grid-cols-2 gap-2 leading-relaxed">
                  <div>
                    <strong className="text-[#111111] font-semibold text-[11px]">{config.company.legalEntity}</strong><br />
                    {config.company.studioAddress}, {config.company.cityStatePin}<br />
                    CIN: {config.company.cin} | {config.company.supportEmail} | {config.company.supportPhone}
                  </div>
                  <div className="sm:text-right">
                    <strong className="text-[#111111]">GSTIN: {config.company.gstin}</strong><br />
                    PAN: {config.company.pan} | State: {config.company.state} (Code: {config.company.stateCode})<br />
                    Place of Supply: {config.company.state} ({config.company.stateCode})
                  </div>
                </div>

                {/* 3. 2-Column Meta Grid (Billed & Shipped To + Invoice Details) */}
                <div className="border-x border-b border-[#111111] grid grid-cols-1 sm:grid-cols-2 text-xs divide-y sm:divide-y-0 sm:divide-x divide-[#111111] bg-white/60">
                  {/* Left: Billed & Shipped To */}
                  <div className="p-3.5 space-y-1">
                    <div className="text-[10px] font-bold text-[#6B7280] uppercase tracking-wider border-b border-[#E5E7EB] pb-1 mb-1.5">
                      Details of Receiver (Billed &amp; Shipped To)
                    </div>
                    <div className="font-bold text-sm text-[#111111]">{customerName}</div>
                    {addressLines.map((line, i) => (
                      <div key={i} className="text-[#374151] leading-tight">{line}</div>
                    ))}
                    <div className="text-[#374151] font-semibold">{cityStatePin}</div>
                    <div className="text-[#4B5563] pt-1">
                      <strong>Phone:</strong> {customerPhone} &nbsp;|&nbsp; <strong>Email:</strong> {order.email || "N/A"}
                    </div>
                    <div className="text-[#4B5563]">
                      <strong>State &amp; Code:</strong> {state} (Code: 27) &nbsp;|&nbsp; <strong>GSTIN:</strong> Unregistered Consumer
                    </div>
                  </div>

                  {/* Right: Invoice Details */}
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
                      <span className="text-[#111111] font-medium">{config.company.state} ({config.company.stateCode})</span>

                      <span className="text-[#6B7280]">Reverse Charge:</span>
                      <span className="text-[#111111] font-medium">No</span>

                      <span className="text-[#6B7280]">Payment Method:</span>
                      <span className="text-[#111111] font-medium uppercase">{order.payment_method || "Online"}</span>

                      <span className="text-[#6B7280]">Payment Status:</span>
                      <strong className="text-[#15803D] font-bold uppercase">{order.payment_status || "PAID"}</strong>
                    </div>
                  </div>
                </div>

                {/* 4. Items Table (Translucent body so watermark is fully visible) */}
                <div className="border-x border-b border-[#111111] overflow-x-auto min-h-[200px] flex flex-col justify-between bg-transparent">
                  <table className="w-full text-left text-xs border-collapse bg-transparent">
                    <thead>
                      <tr className="bg-[#111111] text-white text-[10px] uppercase tracking-wider">
                        <th className="py-2.5 px-2.5 text-center w-8 border-r border-[#374151]">#</th>
                        <th className="py-2.5 px-3 border-r border-[#374151]">Description of Goods</th>
                        <th className="py-2.5 px-2.5 text-center w-14 border-r border-[#374151]">HSN</th>
                        <th className="py-2.5 px-2 text-center w-10 border-r border-[#374151]">Qty</th>
                        <th className="py-2.5 px-3 text-right w-24 border-r border-[#374151]">Rate (₹)</th>
                        <th className="py-2.5 px-3 text-right w-24 border-r border-[#374151]">Taxable (₹)</th>
                        <th className="py-2.5 px-2.5 text-right w-20 border-r border-[#374151]">CGST (9%)</th>
                        <th className="py-2.5 px-2.5 text-right w-20 border-r border-[#374151]">SGST (9%)</th>
                        <th className="py-2.5 px-3 text-right w-24">Total (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7EB] text-[11px] bg-transparent">
                      ${computedItems.map((item: any, idx: number) => (
                        <tr key={item.id || idx} className="bg-transparent hover:bg-[#FAF9F6]/40 transition-colors">
                          <td className="py-3 px-2.5 text-center text-[#6B7280] border-r border-[#E5E7EB]">{idx + 1}</td>
                          <td className="py-3 px-3 border-r border-[#E5E7EB]">
                            <div className="font-semibold text-[#111111]">{item.name_snapshot}</div>
                            <div className="text-[10px] text-[#6B7280] font-mono">
                              SKU: {item.sku_snapshot || "VLA-SKU"}
                              {item.variant_label ? ` | Variant: ${item.variant_label}` : ""}
                            </div>
                          </td>
                          <td className="py-3 px-2.5 text-center text-[#4B5563] font-mono border-r border-[#E5E7EB]">{item.hsnCode}</td>
                          <td className="py-3 px-2 text-center text-[#111111] font-semibold border-r border-[#E5E7EB]">{item.qty}</td>
                          <td className="py-3 px-3 text-right text-[#374151] border-r border-[#E5E7EB]">
                            {formatINR(item.unitPrice)}
                          </td>
                          <td className="py-3 px-3 text-right text-[#111111] font-medium border-r border-[#E5E7EB]">
                            {formatINR(item.taxableValue)}
                          </td>
                          <td className="py-3 px-2.5 text-right text-[#4B5563] border-r border-[#E5E7EB]">
                            {formatINR(item.cgst)}
                          </td>
                          <td className="py-3 px-2.5 text-right text-[#4B5563] border-r border-[#E5E7EB]">
                            {formatINR(item.sgst)}
                          </td>
                          <td className="py-3 px-3 text-right font-bold text-[#111111]">
                            {formatINR(item.lineTotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-[#FAF9F6]/85 font-semibold border-t-2 border-[#111111] text-[11px]">
                        <td colSpan={3} className="py-2.5 px-3 text-right uppercase tracking-wider text-[#4B5563] border-r border-[#E5E7EB]">
                          Total Items: {computedItems.length}
                        </td>
                        <td className="py-2.5 px-2 text-center text-[#111111] border-r border-[#E5E7EB]">
                          {computedItems.reduce((s: number, i: any) => s + i.qty, 0)}
                        </td>
                        <td className="py-2.5 px-3 border-r border-[#E5E7EB]"></td>
                        <td className="py-2.5 px-3 text-right text-[#111111] border-r border-[#E5E7EB]">
                          {formatINR(totalTaxable)}
                        </td>
                        <td className="py-2.5 px-2.5 text-right text-[#111111] border-r border-[#E5E7EB]">
                          {formatINR(totalCgst)}
                        </td>
                        <td className="py-2.5 px-2.5 text-right text-[#111111] border-r border-[#E5E7EB]">
                          {formatINR(totalSgst)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-[#111111] font-bold">
                          {formatINR(totalAmount)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* 5. GST Summary & Financial Total */}
                <div className="border-x border-b border-[#111111] p-3.5 bg-[#FAF9F6]/80 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#4B5563] mb-1.5">
                      GST Tax Breakdown (Intra-State: Maharashtra 27)
                    </div>
                    <table className="w-full text-[10px] border border-[#E5E7EB] bg-white/80">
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
                      <span className="font-semibold text-[#111111] not-italic">{amountInWords}</span>
                    </div>
                  </div>

                  {/* Final Totals Box */}
                  <div className="sm:border-l sm:border-[#111111] sm:pl-4 space-y-1.5 text-xs">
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
              </div>

              {/* Bottom Section: Terms, Bank Details & Digital Signature (Pushed to bottom of A4) */}
              <div className="border-x border-b border-[#111111] rounded-b-lg p-3.5 bg-white/90 grid grid-cols-1 sm:grid-cols-2 gap-4 text-[10px] leading-relaxed mt-auto">
                <div>
                  <div className="font-bold text-[#111111] uppercase tracking-wider mb-1">
                    Declaration &amp; Warranty Terms:
                  </div>
                  <p className="text-[#4B5563] mb-1">
                    1. {config.declarationText}
                  </p>
                  <p className="text-[#4B5563] mb-1.5">
                    2. {config.warrantyText}
                  </p>
                  <div className="text-[9px] text-[#6B7280] font-mono border-t border-[#E5E7EB] pt-1">
                    Bank: {config.bankDetails.bankName} | A/C: {config.bankDetails.accountNo} | IFSC: {config.bankDetails.ifsc}
                  </div>
                </div>

                {/* Digital Signature Box (Admin Controlled) */}
                <div className="text-center sm:text-right flex flex-col justify-between items-center sm:items-end">
                  <div className="text-[11px] font-bold text-[#111111]">
                    For {config.company.legalEntity}
                  </div>

                  {config.signature.enabled && (
                    <div className="my-2 border border-dashed border-[#15803D] bg-[#F0FDF4]/90 px-4 py-2 rounded-lg text-center shadow-xs">
                      {config.signature.signatureImageUrl ? (
                        <div className="relative w-32 h-10 mx-auto">
                          <img
                            src={config.signature.signatureImageUrl}
                            alt="Digital Signature"
                            className="w-full h-full object-contain"
                          />
                        </div>
                      ) : (
                        <>
                          <span className="text-[10.5px] text-[#15803D] font-bold tracking-wider uppercase block">
                            ✔ {config.signature.signedDateText || "Digitally Signed"}
                          </span>
                          <span className="text-[10px] font-semibold text-[#111111] block mt-0.5">
                            {config.signature.signatoryName}
                          </span>
                          <span className="text-[9px] text-[#6B7280] block">
                            {config.signature.designation}
                          </span>
                        </>
                      )}
                    </div>
                  )}

                  <div className="text-[9px] text-[#9CA3AF]">
                    Registered under Central Goods and Services Tax Act 2017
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
