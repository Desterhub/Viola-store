"use client";

import React, { useRef } from "react";
import {
  InvoiceCustomizationConfig,
  DEFAULT_INVOICE_CONFIG,
} from "@/lib/constants/invoiceConfig";
import { WATERMARK_CONFIG } from "@/lib/constants/watermark";
import { formatINR, numberToWordsINR } from "@/lib/utils/currency";
import { Phone, Mail, Globe, User, FileText, CheckCircle2, ShieldCheck, Landmark, Move } from "lucide-react";

export interface InvoiceOrderData {
  order_number: number | string;
  placed_at?: string;
  payment_method?: string;
  payment_status?: string;
  total?: number;
  subtotal?: number;
  shipping_fee?: number;
  discount?: number;
  email?: string;
  phone?: string;
  shipping_address?: {
    name?: string;
    phone?: string;
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
  order_items?: Array<{
    id?: string;
    name_snapshot?: string;
    sku_snapshot?: string;
    qty?: number;
    unit_price?: number;
    hsn?: string;
  }>;
}

export interface ViolaTaxInvoiceProps {
  order: InvoiceOrderData;
  config?: InvoiceCustomizationConfig;
  isInteractive?: boolean;
  onWatermarkDrag?: (newTopPercent: number) => void;
  isDraggingWatermark?: boolean;
}

export function ViolaTaxInvoice({
  order,
  config = DEFAULT_INVOICE_CONFIG,
  isInteractive = false,
  onWatermarkDrag,
  isDraggingWatermark = false,
}: ViolaTaxInvoiceProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Fallbacks & Defaults
  const shippingAddr = order.shipping_address || {};
  const customerName = shippingAddr.name || order.email?.split("@")[0] || "Harsh Shah";
  const customerPhone = shippingAddr.phone || order.phone || "9867000323";
  const customerEmail = order.email || "hs6462196@gmail.com";
  const line1 = shippingAddr.line1 || "A-12, Tej Kiran Society, Ram Mandir Road";
  const line2 = shippingAddr.line2 || "Vile Parle (East), Near Gawade Hospital";
  const city = shippingAddr.city || "Mumbai";
  const state = shippingAddr.state || "Maharashtra";
  const pincode = shippingAddr.pincode || "400057";

  const orderNum = order.order_number || 53348;
  const invoiceNum = `${config.numbering?.prefix || "VLA-"}${orderNum}`;
  const invoiceDate = order.placed_at
    ? new Date(order.placed_at).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "06 Nov 2026";

  // State & Inter-state Determination (Supplier is Maharashtra, code 27)
  const isInterState = state.toLowerCase().trim() !== "maharashtra" && state.toLowerCase().trim() !== "mh";
  const stateCode = isInterState ? "—" : "27";
  const placeOfSupply = `${state} (${stateCode})`;

  // Calculate Product Financials
  const items = (order.order_items && order.order_items.length > 0)
    ? order.order_items
    : [
        {
          id: "item-default",
          name_snapshot: "PM7000N Integrated Amplifier",
          sku_snapshot: "SKU-prod-amp",
          qty: 1,
          unit_price: 125000,
          hsn: "8518",
        },
      ];

  let totalTaxable = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let totalIgst = 0;
  let totalQty = 0;
  let totalCalculated = 0;

  const processedItems = items.map((item, idx) => {
    const qty = Number(item.qty) || 1;
    const rate = Number(item.unit_price) || 0;
    const lineTotal = qty * rate;
    const taxableValue = Math.round((lineTotal * 100) / 118);
    const taxAmt = lineTotal - taxableValue;

    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    if (isInterState) {
      igst = taxAmt;
      totalIgst += igst;
    } else {
      cgst = Math.round(taxAmt / 2);
      sgst = taxAmt - cgst;
      totalCgst += cgst;
      totalSgst += sgst;
    }

    totalQty += qty;
    totalTaxable += taxableValue;
    totalCalculated += lineTotal;

    const nameLower = (item.name_snapshot || "").toLowerCase();
    const hsnCode = item.hsn || (nameLower.includes("turntable") ? "8519" : "8518");

    // Split title and variant
    const nameParts = (item.name_snapshot || "PM7000N Integrated Amplifier").split(" ");
    const primaryName = nameParts.slice(0, 2).join(" ");
    const secondaryName = nameParts.slice(2).join(" ");

    return {
      sr: idx + 1,
      primaryName,
      secondaryName,
      sku: item.sku_snapshot || "SKU-prod-amp",
      hsn: hsnCode,
      qty,
      rate,
      taxableValue,
      cgst,
      sgst,
      igst,
      lineTotal,
    };
  });

  const grandTotal = order.total || totalCalculated;
  const totalTax = isInterState ? totalIgst : totalCgst + totalSgst;
  const amountWords = numberToWordsINR(grandTotal);

  // Watermark Positioning
  const watermarkOpacity = config.watermark?.enabled ? config.watermark.opacity : 0;
  const watermarkWidth = config.watermark?.widthPercent || 54;
  const currentTopPercent = config.watermark?.topPercent !== undefined ? config.watermark.topPercent : 50;

  // Drag interaction handler
  const handlePointerDown = (e: React.PointerEvent) => {
    if (!isInteractive || !onWatermarkDrag || !containerRef.current) return;
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);

    const handlePointerMove = (moveEvent: PointerEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const relativeY = moveEvent.clientY - rect.top;
      let percent = Math.round((relativeY / rect.height) * 100);
      percent = Math.max(18, Math.min(82, percent));
      onWatermarkDrag(percent);
    };

    const handlePointerUp = (upEvent: PointerEvent) => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  };

  return (
    <div
      ref={containerRef}
      className="invoice-master-sheet bg-white border border-[#D5CEC5] rounded-xl shadow-lg relative overflow-hidden flex flex-col justify-between text-[#111111] select-text"
      style={{
        maxWidth: "820px",
        minHeight: "1080px",
        padding: "24px 28px 0 28px",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
      }}
    >
      {/* =========================================================================
          SECTION E: VIOLA WATERMARK LAYER (Background)
          ========================================================================= */}
      <div
        onPointerDown={isInteractive ? handlePointerDown : undefined}
        className={`absolute left-1/2 select-none z-0 flex flex-col items-center justify-center transition-all ${
          isInteractive ? (isDraggingWatermark ? "cursor-grabbing z-30" : "cursor-grab hover:ring-2 hover:ring-dashed hover:ring-[#581825]/50 z-20") : "pointer-events-none"
        }`}
        style={{
          top: `${currentTopPercent}%`,
          transform: `translate(-50%, -50%) rotate(${config.watermark?.rotationDeg || 0}deg)`,
          width: `${watermarkWidth}%`,
          opacity: watermarkOpacity,
        }}
        title={isInteractive ? "Click and drag to position watermark on the bill" : undefined}
      >
        {isInteractive && (
          <div
            className={`absolute -top-7 px-2.5 py-0.5 rounded-full text-[9px] font-bold shadow flex items-center gap-1 transition-opacity ${
              isDraggingWatermark
                ? "bg-[#581825] text-white opacity-100 scale-105"
                : "bg-white text-[#581825] border border-[#581825]/30 opacity-90"
            }`}
          >
            <Move className="w-3 h-3" />
            <span>Drag Watermark • {currentTopPercent}%</span>
          </div>
        )}
        <img
          src={config.watermark?.customImageUrl || WATERMARK_CONFIG.dataUri}
          alt="VIOLA Watermark"
          className="w-full h-auto block select-none pointer-events-none"
          draggable={false}
        />
      </div>

      {/* Main Content Sections (Layers Above Watermark) */}
      <div className="relative z-10 flex-1 flex flex-col justify-between space-y-4">
        
        {/* =========================================================================
            SECTION A: BRAND HEADER
            ========================================================================= */}
        <div className="flex items-center justify-between pb-3.5 border-b border-[#E5DDD5]">
          {/* Left: Original Logo Icon + Brand Title + Tagline */}
          <div className="flex items-center gap-4">
            <div className="shrink-0 flex items-center">
              <img
                src={config.header?.logoUrl || "/assets/viola_logo.svg"}
                alt="VIOLA"
                style={{ width: `${config.header?.logoWidthPx || 96}px`, height: "auto" }}
                className="block select-none"
              />
            </div>
            <div>
              <div
                className="font-serif text-3xl sm:text-4xl font-normal tracking-[0.25em] leading-none"
                style={{ color: config.theme?.primaryColor || "#581825" }}
              >
                {config.header?.brandName || "VIOLA"}
              </div>
              <div className="text-[8.5px] sm:text-[9.5px] uppercase tracking-[0.18em] text-[#6B7280] mt-1 font-medium">
                {config.header?.tagline || "PREMIUM AUDIO & ACOUSTIC RETAIL"}
              </div>
            </div>
          </div>

          {/* Right: TAX INVOICE + Statutory Reference + Original Recipient Badge */}
          <div className="text-right space-y-1">
            <h1
              className="font-serif text-xl sm:text-2xl font-bold tracking-wider leading-tight"
              style={{ color: config.theme?.primaryColor || "#581825" }}
            >
              {config.header?.title || "TAX INVOICE"}
            </h1>
            <p className="text-[8.5px] text-[#4B5563] font-medium">
              {config.header?.statutoryReference || "(Issued under Rule 46 of CGST Rules, 2017)"}
            </p>
            <div className="inline-block mt-0.5">
              <span
                className="px-2.5 py-0.5 rounded-md text-[8.5px] font-bold tracking-wider uppercase inline-block border"
                style={{
                  backgroundColor: "#F5EBE1",
                  borderColor: "#E5D7C9",
                  color: config.theme?.primaryColor || "#581825",
                }}
              >
                {config.header?.badgeText || "ORIGINAL FOR RECIPIENT"}
              </span>
            </div>
          </div>
        </div>

        {/* =========================================================================
            SECTION B: COMPANY INFORMATION
            ========================================================================= */}
        <div className="grid grid-cols-12 gap-4 py-2 border-b border-[#E5DDD5] text-[10px] text-[#374151]">
          {/* Left Block: Company Name, Address, CIN & Contact Row */}
          <div className="col-span-7 space-y-1">
            <div className="font-bold text-xs text-[#111111]">
              {config.company?.legalEntity || "VIOLA AUDIO PRIVATE LIMITED"}
            </div>
            <div className="text-[#4B5563]">
              {config.company?.studioAddress || "Acoustic Studio, Bandra West, Mumbai, Maharashtra 400050"}
            </div>
            <div className="font-mono text-[#4B5563]">
              CIN: {config.company?.cin || "U32109MH2023PTC401829"}
            </div>
            {/* Contact Strip with Lucide Icons */}
            <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[9px] text-[#4B5563]">
              <span className="inline-flex items-center gap-1">
                <Phone className="w-3 h-3 text-[#581825]" />
                {config.company?.supportPhone || "+91 84240 34536"}
              </span>
              <span className="inline-flex items-center gap-1">
                <Mail className="w-3 h-3 text-[#581825]" />
                {config.company?.supportEmail || "redefineaudio@gmail.com"}
              </span>
              <span className="inline-flex items-center gap-1">
                <Globe className="w-3 h-3 text-[#581825]" />
                {config.company?.website || "www.violaaudio.in"}
              </span>
            </div>
          </div>

          {/* Right Block: GSTIN, PAN, State, Place of Supply */}
          <div className="col-span-5 text-right space-y-1 pl-4 border-l border-[#E5DDD5]">
            <div className="text-xs">
              <span className="text-[#6B7280]">GSTIN: </span>
              <strong className="text-[#111111] font-mono tracking-wide">
                {config.company?.gstin || "27AABCU9603R1ZM"}
              </strong>
            </div>
            <div className="text-[#4B5563]">
              <span className="text-[#6B7280]">PAN: </span>
              <span className="font-mono">{config.company?.pan || "AABCU9603R"}</span>
            </div>
            <div className="text-[#4B5563]">
              State: {config.company?.state || "Maharashtra"} (Code: {config.company?.stateCode || "27"})
            </div>
            <div className="text-[#4B5563]">
              Place of Supply: {placeOfSupply}
            </div>
          </div>
        </div>

        {/* =========================================================================
            SECTION C: CUSTOMER & INVOICE DETAILS (Two Cards with Mauve Headers)
            ========================================================================= */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          
          {/* Card 1: BILL TO (RECEIVER) */}
          <div className="rounded-lg border border-[#E5DDD5] overflow-hidden bg-white/80">
            {/* Mauve Header Bar */}
            <div
              className="px-3 py-1.5 flex items-center gap-1.5 border-b border-[#E5DDD5]"
              style={{ backgroundColor: config.theme?.cardHeaderBg || "#F5EAE6" }}
            >
              <User className="w-3.5 h-3.5" style={{ color: config.theme?.primaryColor || "#581825" }} />
              <span
                className="text-[10px] font-bold tracking-wider uppercase font-serif"
                style={{ color: config.theme?.primaryColor || "#581825" }}
              >
                {config.customerLabels?.billToHeader || "BILL TO (RECEIVER)"}
              </span>
            </div>
            {/* Card Body */}
            <div className="p-3 text-[10px] text-[#374151] space-y-1">
              <div className="font-bold text-xs text-[#111111]">{customerName}</div>
              <div className="text-[#4B5563] leading-relaxed">
                {line1},<br />
                {line2 ? `${line2}, ` : ""}
                {city}, {state} - {pincode}
              </div>
              <div className="pt-0.5 text-[#4B5563]">
                <span>Phone: {customerPhone}</span>
                <span className="mx-1.5 text-[#D1D5DB]">|</span>
                <span>Email: {customerEmail}</span>
              </div>
              <div className="text-[#4B5563]">
                State: {state} (Code: {stateCode})
              </div>
              <div className="text-[#4B5563]">
                GSTIN: <span className="font-medium text-[#111111]">{config.customerLabels?.customerCategoryDefault || "Unregistered (Consumer)"}</span>
              </div>
            </div>
          </div>

          {/* Card 2: INVOICE DETAILS */}
          <div className="rounded-lg border border-[#E5DDD5] overflow-hidden bg-white/80">
            {/* Mauve Header Bar */}
            <div
              className="px-3 py-1.5 flex items-center gap-1.5 border-b border-[#E5DDD5]"
              style={{ backgroundColor: config.theme?.cardHeaderBg || "#F5EAE6" }}
            >
              <FileText className="w-3.5 h-3.5" style={{ color: config.theme?.primaryColor || "#581825" }} />
              <span
                className="text-[10px] font-bold tracking-wider uppercase font-serif"
                style={{ color: config.theme?.primaryColor || "#581825" }}
              >
                {config.customerLabels?.invoiceDetailsHeader || "INVOICE DETAILS"}
              </span>
            </div>
            {/* Card Body with Aligned Colons */}
            <div className="p-3 text-[10px] text-[#374151] space-y-1">
              <div className="grid grid-cols-12 gap-1">
                <span className="col-span-5 text-[#6B7280]">Invoice Number</span>
                <span className="col-span-1 text-center text-[#9CA3AF]">:</span>
                <span className="col-span-6 font-bold text-[#111111] font-mono">{invoiceNum}</span>
              </div>
              <div className="grid grid-cols-12 gap-1">
                <span className="col-span-5 text-[#6B7280]">Invoice Date</span>
                <span className="col-span-1 text-center text-[#9CA3AF]">:</span>
                <span className="col-span-6 font-medium text-[#111111]">{invoiceDate}</span>
              </div>
              <div className="grid grid-cols-12 gap-1">
                <span className="col-span-5 text-[#6B7280]">Order Reference</span>
                <span className="col-span-1 text-center text-[#9CA3AF]">:</span>
                <span className="col-span-6 font-bold text-[#111111]">#{orderNum}</span>
              </div>
              <div className="grid grid-cols-12 gap-1">
                <span className="col-span-5 text-[#6B7280]">Place of Supply</span>
                <span className="col-span-1 text-center text-[#9CA3AF]">:</span>
                <span className="col-span-6 text-[#111111]">{placeOfSupply}</span>
              </div>
              <div className="grid grid-cols-12 gap-1">
                <span className="col-span-5 text-[#6B7280]">Reverse Charge</span>
                <span className="col-span-1 text-center text-[#9CA3AF]">:</span>
                <span className="col-span-6 text-[#111111]">{config.customerLabels?.reverseChargeDefault || "No"}</span>
              </div>
              <div className="grid grid-cols-12 gap-1">
                <span className="col-span-5 text-[#6B7280]">Payment Method</span>
                <span className="col-span-1 text-center text-[#9CA3AF]">:</span>
                <span className="col-span-6 font-bold text-[#111111] uppercase tracking-wide">
                  {order.payment_method || "RAZORPAY"}
                </span>
              </div>
              <div className="grid grid-cols-12 gap-1 items-center">
                <span className="col-span-5 text-[#6B7280]">Payment Status</span>
                <span className="col-span-1 text-center text-[#9CA3AF]">:</span>
                <span className="col-span-6">
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#DCFCE7] text-[#15803D] uppercase inline-block">
                    {order.payment_status || "PAID"}
                  </span>
                </span>
              </div>
            </div>
          </div>

        </div>

        {/* =========================================================================
            SECTION D: PRODUCT TABLE
            ========================================================================= */}
        <div className="border border-[#E5DDD5] rounded-lg overflow-hidden bg-transparent">
          <table className="w-full text-left text-[10px] border-collapse bg-transparent">
            {/* Burgundy Table Header */}
            <thead>
              <tr
                className="text-white text-[9px] uppercase font-bold tracking-wider"
                style={{ backgroundColor: config.theme?.tableHeaderBg || "#581825" }}
              >
                <th className="py-2 px-2 text-center w-8 border-r border-[#6B2030]">#</th>
                <th className="py-2 px-3 border-r border-[#6B2030]">DESCRIPTION OF GOODS</th>
                <th className="py-2 px-2 text-center w-14 border-r border-[#6B2030]">HSN</th>
                <th className="py-2 px-2 text-center w-10 border-r border-[#6B2030]">QTY</th>
                <th className="py-2 px-2.5 text-right w-20 border-r border-[#6B2030]">RATE (₹)</th>
                <th className="py-2 px-2.5 text-right w-24 border-r border-[#6B2030]">TAXABLE VALUE (₹)</th>
                {!isInterState ? (
                  <>
                    <th className="py-2 px-2 text-right w-18 border-r border-[#6B2030]">CGST (9%) (₹)</th>
                    <th className="py-2 px-2 text-right w-18 border-r border-[#6B2030]">SGST (9%) (₹)</th>
                  </>
                ) : (
                  <th className="py-2 px-2 text-right w-24 border-r border-[#6B2030]">IGST (18%) (₹)</th>
                )}
                <th className="py-2 px-3 text-right w-24">TOTAL (₹)</th>
              </tr>
            </thead>
            {/* Transparent Product Rows (So Watermark shows through without obstruction) */}
            <tbody className="bg-transparent divide-y divide-[#E5DDD5]">
              {processedItems.map((item) => (
                <tr key={item.sr} className="bg-transparent hover:bg-white/40 transition-colors">
                  <td className="py-2.5 px-2 text-center text-[#6B7280] font-medium border-r border-[#E5DDD5]">
                    {item.sr}
                  </td>
                  <td className="py-2.5 px-3 border-r border-[#E5DDD5]">
                    <div className="font-bold text-[#111111] text-[10.5px]">
                      {item.primaryName}
                    </div>
                    {item.secondaryName && (
                      <div className="text-[#374151] font-medium text-[10px]">
                        {item.secondaryName}
                      </div>
                    )}
                    <div className="text-[8.5px] text-[#6B7280] font-mono mt-0.5">
                      SKU: {item.sku}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-center font-mono text-[#4B5563] border-r border-[#E5DDD5]">
                    {item.hsn}
                  </td>
                  <td className="py-2.5 px-2 text-center font-bold text-[#111111] border-r border-[#E5DDD5]">
                    {item.qty}
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-medium text-[#111111] border-r border-[#E5DDD5]">
                    {formatINR(item.rate)}
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-bold text-[#111111] border-r border-[#E5DDD5]">
                    {formatINR(item.taxableValue)}
                  </td>
                  {!isInterState ? (
                    <>
                      <td className="py-2.5 px-2 text-right font-medium text-[#374151] border-r border-[#E5DDD5]">
                        {formatINR(item.cgst)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-medium text-[#374151] border-r border-[#E5DDD5]">
                        {formatINR(item.sgst)}
                      </td>
                    </>
                  ) : (
                    <td className="py-2.5 px-2 text-right font-medium text-[#374151] border-r border-[#E5DDD5]">
                      {formatINR(item.igst)}
                    </td>
                  )}
                  <td className="py-2.5 px-3 text-right font-bold text-[#111111]">
                    {formatINR(item.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
            {/* Table Footer Total Items Row */}
            <tfoot>
              <tr className="bg-[#FAF8F5]/90 border-t-2 border-[#111111] font-bold text-[9.5px]">
                <td colSpan={3} className="py-2 px-3 text-right uppercase tracking-wider text-[#111111] border-r border-[#E5DDD5]">
                  TOTAL ITEMS: {processedItems.length}
                </td>
                <td className="py-2 px-2 text-center text-[#111111] border-r border-[#E5DDD5]">
                  {totalQty}
                </td>
                <td className="py-2 px-2.5 border-r border-[#E5DDD5]" />
                <td className="py-2 px-2.5 text-right text-[#111111] border-r border-[#E5DDD5]">
                  {formatINR(totalTaxable)}
                </td>
                {!isInterState ? (
                  <>
                    <td className="py-2 px-2 text-right text-[#374151] border-r border-[#E5DDD5]">
                      {formatINR(totalCgst)}
                    </td>
                    <td className="py-2 px-2 text-right text-[#374151] border-r border-[#E5DDD5]">
                      {formatINR(totalSgst)}
                    </td>
                  </>
                ) : (
                  <td className="py-2 px-2 text-right text-[#374151] border-r border-[#E5DDD5]">
                    {formatINR(totalIgst)}
                  </td>
                )}
                <td className="py-2 px-3 text-right text-xs text-[#111111]">
                  {formatINR(grandTotal)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* =========================================================================
            SECTION F & G: GST BREAKDOWN & GRAND TOTAL SUMMARY
            ========================================================================= */}
        <div className="grid grid-cols-12 gap-4">
          
          {/* Left Column: GST Breakdown Table & Amount in Words */}
          <div className="col-span-7 rounded-lg border border-[#E5DDD5] p-3 bg-white/70 space-y-2.5">
            <div
              className="text-[9.5px] font-bold uppercase tracking-wider font-serif"
              style={{ color: config.theme?.primaryColor || "#581825" }}
            >
              {!isInterState
                ? `GST TAX BREAKDOWN (INTRA-STATE: MAHARASHTRA 27)`
                : `GST TAX BREAKDOWN (INTER-STATE: ${state.toUpperCase()})`}
            </div>

            <table className="w-full text-[9px] border-collapse bg-transparent">
              <thead>
                <tr className="bg-[#FAF8F5] text-[#4B5563] border-y border-[#E5DDD5] font-semibold text-[8px] uppercase">
                  <th className="py-1 px-1.5 text-left">HSN/SAC</th>
                  <th className="py-1 px-1.5 text-right">TAXABLE VALUE (₹)</th>
                  {!isInterState ? (
                    <>
                      <th className="py-1 px-1.5 text-right">CGST (9%) (₹)</th>
                      <th className="py-1 px-1.5 text-right">SGST (9%) (₹)</th>
                    </>
                  ) : (
                    <th className="py-1 px-1.5 text-right">IGST (18%) (₹)</th>
                  )}
                  <th className="py-1 px-1.5 text-right font-bold text-[#111111]">TOTAL TAX (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DDD5]">
                <tr className="bg-transparent">
                  <td className="py-1.5 px-1.5 font-mono text-[#374151]">8518</td>
                  <td className="py-1.5 px-1.5 text-right font-medium text-[#111111]">{formatINR(totalTaxable)}</td>
                  {!isInterState ? (
                    <>
                      <td className="py-1.5 px-1.5 text-right text-[#4B5563]">{formatINR(totalCgst)}</td>
                      <td className="py-1.5 px-1.5 text-right text-[#4B5563]">{formatINR(totalSgst)}</td>
                    </>
                  ) : (
                    <td className="py-1.5 px-1.5 text-right text-[#4B5563]">{formatINR(totalIgst)}</td>
                  )}
                  <td className="py-1.5 px-1.5 text-right font-bold text-[#111111]">{formatINR(totalTax)}</td>
                </tr>
              </tbody>
            </table>

            {/* Amount in Words */}
            <div className="pt-1 border-t border-[#E5DDD5] text-[9.5px]">
              <span className="font-bold text-[#111111]">Amount in Words:</span>
              <div className="font-bold text-[#111111] mt-0.5 capitalize leading-snug">
                {amountWords}
              </div>
            </div>
          </div>

          {/* Right Column: Totals List & Solid Burgundy Grand Total Banner */}
          <div className="col-span-5 rounded-lg border border-[#E5DDD5] p-3 bg-white/70 flex flex-col justify-between">
            <div className="space-y-1.5 text-[9.5px] text-[#374151]">
              <div className="flex justify-between items-center">
                <span className="text-[#6B7280]">Total Taxable Value</span>
                <span className="font-medium text-[#111111]">{formatINR(totalTaxable)}</span>
              </div>
              {!isInterState ? (
                <>
                  <div className="flex justify-between items-center">
                    <span className="text-[#6B7280]">Central GST (CGST @ 9%)</span>
                    <span className="font-medium text-[#111111]">{formatINR(totalCgst)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#6B7280]">State GST (SGST @ 9%)</span>
                    <span className="font-medium text-[#111111]">{formatINR(totalSgst)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between items-center">
                  <span className="text-[#6B7280]">Integrated GST (IGST @ 18%)</span>
                  <span className="font-medium text-[#111111]">{formatINR(totalIgst)}</span>
                </div>
              )}
              <div className="flex justify-between items-center pt-1 border-t border-[#E5DDD5]">
                <span className="text-[#6B7280]">Shipping &amp; Insurance</span>
                <span className="font-bold text-[#15803D] uppercase tracking-wide">
                  {(order.shipping_fee && order.shipping_fee > 0) ? formatINR(order.shipping_fee) : "FREE"}
                </span>
              </div>
            </div>

            {/* Solid Deep Burgundy Grand Total Pill Box */}
            <div
              className="mt-3 px-3 py-2 rounded-lg text-white flex justify-between items-center shadow-xs"
              style={{ backgroundColor: config.theme?.grandTotalBg || "#581825" }}
            >
              <span className="text-[11px] font-bold uppercase tracking-wider font-serif">
                Grand Total (INR)
              </span>
              <span className="text-base font-bold font-mono tracking-tight">
                {formatINR(grandTotal)}
              </span>
            </div>
          </div>

        </div>

        {/* =========================================================================
            SECTION H: TERMS, WARRANTY & VERIFIED DIGITAL SIGNATURE
            ========================================================================= */}
        <div className="grid grid-cols-12 gap-4 py-2 border-t border-[#E5DDD5] items-end text-[9px]">
          {/* Left: Terms and Warranty Statements */}
          <div className="col-span-7 space-y-1 text-[#4B5563]">
            <div className="font-bold text-[9.5px] text-[#111111] flex items-center gap-1">
              <FileText className="w-3 h-3 text-[#581825]" />
              <span>{config.declaration?.termsHeading || "TERMS & WARRANTY CONDITIONS:"}</span>
            </div>
            <ul className="list-disc pl-4 space-y-0.5 leading-relaxed text-[#4B5563]">
              <li>
                {config.declaration?.bullet1 ||
                  "We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct."}
              </li>
              <li>
                {config.declaration?.bullet2 ||
                  "Covered under 1-Year Official Manufacturer Brand Warranty. Computer-generated tax invoice."}
              </li>
            </ul>
          </div>

          {/* Right: Digital Signature Badge */}
          <div className="col-span-5 text-right space-y-1">
            <div className="text-[9.5px] font-bold text-[#111111]">
              {config.signature?.forEntityText || `For ${config.company?.legalEntity || "VIOLA AUDIO PRIVATE LIMITED"}`}
            </div>

            {config.signature?.enabled && (
              <div className="inline-block mt-0.5">
                <div
                  className="rounded-lg border px-3 py-1.5 text-center bg-[#F0FDF4] shadow-2xs"
                  style={{ borderColor: "#86EFAC" }}
                >
                  {config.signature?.signatureImageUrl ? (
                    <img
                      src={config.signature.signatureImageUrl}
                      alt="Signature"
                      className="h-8 max-w-[140px] mx-auto object-contain mb-0.5"
                    />
                  ) : (
                    <div className="flex items-center justify-center gap-1 text-[#15803D] font-bold text-[9px] mb-0.5">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{config.signature?.signedDateText || "Digitally Signed"}</span>
                    </div>
                  )}
                  <div className="font-bold text-[#111111] text-[9.5px] leading-tight">
                    {config.signature?.signatoryName || "Harsh Shah"}
                  </div>
                  <div className="text-[8px] text-[#6B7280]">
                    {config.signature?.designation || "Authorised Signatory"}
                  </div>
                </div>
              </div>
            )}

            <div className="text-[7.5px] text-[#9CA3AF] italic">
              {config.signature?.statutoryActText || "Registered under Central Goods and Services Tax Act 2017"}
            </div>
          </div>
        </div>

      </div>

      {/* =========================================================================
          SECTION H (BOTTOM): FULL-WIDTH SOLID BURGUNDY BANK DETAILS BAR
          ========================================================================= */}
      {config.bankDetails?.showBottomBar !== false && (
        <div
          className="relative z-10 -mx-[28px] mt-4 px-6 py-2 text-white flex items-center justify-between text-[9px] font-medium"
          style={{
            backgroundColor: config.theme?.footerBarBg || "#581825",
            borderBottomLeftRadius: "11px",
            borderBottomRightRadius: "11px",
          }}
        >
          {/* Bank Details Strip */}
          <div className="flex items-center gap-4 sm:gap-8 flex-wrap">
            <span className="inline-flex items-center gap-1.5 font-bold tracking-wider uppercase font-serif">
              <Landmark className="w-3.5 h-3.5 text-[#C9A227]" />
              <span>Bank: {config.bankDetails?.bankName || "HDFC Bank Ltd"}</span>
            </span>
            <span className="text-white/40">|</span>
            <span className="font-mono">
              A/C: <strong>{config.bankDetails?.accountNo || "50288884727184"}</strong>
            </span>
            <span className="text-white/40">|</span>
            <span className="font-mono">
              IFSC: <strong>{config.bankDetails?.ifsc || "HDFC0000084"}</strong>
            </span>
          </div>

          {/* Decorative Subtle Gold Wave Flourish */}
          <div className="hidden sm:block opacity-40">
            <svg width="60" height="14" viewBox="0 0 60 14" fill="none">
              <path
                d="M1 7C10 1 18 13 28 7C38 1 48 13 59 7"
                stroke="#C9A227"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}

