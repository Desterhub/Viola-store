import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getFallbackOrders } from "@/lib/auth/admin-session";
import { findFallbackOrderByIdOrNumber, type FallbackOrderRecord } from "@/lib/fallback/orders-store";
import {
  DEFAULT_INVOICE_CONFIG,
  InvoiceCustomizationConfig,
  mergeInvoiceConfig,
} from "@/lib/constants/invoiceConfig";
import { WATERMARK_CONFIG } from "@/lib/constants/watermark";
import { formatINR, numberToWordsINR } from "@/lib/utils/currency";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const orderIdOrNum = params.id;
  const adminClient = createAdminClient();

  // 1. Fetch live invoice customization settings from DB
  let invoiceConfig: InvoiceCustomizationConfig = DEFAULT_INVOICE_CONFIG;
  try {
    const { data: configRow } = await adminClient
      .from("settings")
      .select("*")
      .eq("key", "invoice_customization")
      .maybeSingle();

    if (configRow) {
      const saved = (configRow as any).value || (configRow as any).jsonb || (configRow as any).data;
      if (saved && typeof saved === "object") {
        invoiceConfig = mergeInvoiceConfig(saved);
      }
    }
  } catch {
    // Fallback to default
  }

  // 2. Fetch real order from database using Admin Client
  let orderQuery = adminClient
    .from("orders")
    .select("*, order_items(*)");

  if (orderIdOrNum && orderIdOrNum.length > 20) {
    orderQuery = orderQuery.eq("id", orderIdOrNum);
  } else {
    const num = parseInt(orderIdOrNum.replace(/\D/g, ""), 10);
    orderQuery = orderQuery.eq("order_number", num || 0);
  }

  const { data: dbOrder } = await orderQuery.maybeSingle();

  const cookieOrders = (await getFallbackOrders(req.cookies)) as FallbackOrderRecord[];
  const fallbackOrder = !dbOrder
    ? findFallbackOrderByIdOrNumber(orderIdOrNum, cookieOrders)
    : null;

  // If order is found use it; otherwise provide standard fallback for previewing
  const order = dbOrder || fallbackOrder || {
    id: orderIdOrNum,
    order_number: parseInt(orderIdOrNum.replace(/\D/g, ""), 10) || 53348,
    placed_at: new Date().toISOString(),
    email: "hs6462196@gmail.com",
    phone: "9867000323",
    payment_method: "RAZORPAY",
    payment_status: "PAID",
    subtotal: 125000,
    shipping_fee: 0,
    total: 125000,
    shipping_address: {
      name: "Harsh Shah",
      phone: "9867000323",
      line1: "A-12, Tej Kiran Society, Ram Mandir Road",
      line2: "Vile Parle (East), Near Gawade Hospital",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "400057",
    },
    order_items: [
      {
        id: "item-1",
        name_snapshot: "PM7000N Integrated Amplifier",
        sku_snapshot: "SKU-prod-amp",
        qty: 1,
        unit_price: 125000,
      },
    ],
  };

  const shippingAddr = (order.shipping_address as any) || {};
  const customerName = shippingAddr.name || order.email?.split("@")[0] || "Harsh Shah";
  const customerPhone = shippingAddr.phone || order.phone || "9867000323";
  const line1 = shippingAddr.line1 || "A-12, Tej Kiran Society, Ram Mandir Road";
  const line2 = shippingAddr.line2 || "Vile Parle (East), Near Gawade Hospital";
  const city = shippingAddr.city || "Mumbai";
  const state = shippingAddr.state || "Maharashtra";
  const pincode = shippingAddr.pincode || "400057";

  const isInterState = state.toLowerCase().trim() !== "maharashtra" && state.toLowerCase().trim() !== "mh";
  const stateCode = isInterState ? "—" : "27";
  const placeOfSupply = `${state} (${stateCode})`;

  const orderNum = order.order_number || "53348";
  const invoiceNum = `${invoiceConfig.numbering?.prefix || "VLA-"}${orderNum}`;
  const placedDate = order.placed_at
    ? new Date(order.placed_at).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "06 Nov 2026";

  const rawItems = (order.order_items && order.order_items.length > 0)
    ? order.order_items
    : [
        {
          name_snapshot: "PM7000N Integrated Amplifier",
          sku_snapshot: "SKU-prod-amp",
          qty: 1,
          unit_price: 125000,
        },
      ];

  let totalTaxable = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let totalIgst = 0;
  let totalQty = 0;
  let totalCalculated = 0;

  const computedItems = rawItems.map((item: any, idx: number) => {
    const qty = Number(item.qty) || 1;
    const unitPrice = Number(item.unit_price) || 0;
    const lineTotal = qty * unitPrice;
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

    const parts = (item.name_snapshot || "").split(" ");
    const primaryTitle = parts.slice(0, 2).join(" ");
    const secondaryTitle = parts.slice(2).join(" ");

    return {
      sr: idx + 1,
      primaryTitle,
      secondaryTitle,
      sku: item.sku_snapshot || "SKU-prod-amp",
      variant: item.variant_label,
      hsnCode,
      qty,
      unitPrice,
      taxableValue,
      cgst,
      sgst,
      igst,
      lineTotal,
    };
  });

  const totalAmount = order.total || totalCalculated;
  const totalTax = isInterState ? totalIgst : totalCgst + totalSgst;
  const amountInWords = numberToWordsINR(totalAmount);
  const watermarkSrc = invoiceConfig.watermark?.customImageUrl || WATERMARK_CONFIG.dataUri;

  const watermarkOpacity = invoiceConfig.watermark.enabled ? invoiceConfig.watermark.opacity : 0;
  const watermarkWidth = invoiceConfig.watermark.widthPercent || 54;
  const watermarkTop = `${invoiceConfig.watermark.topPercent !== undefined ? invoiceConfig.watermark.topPercent : 50}%`;

  const primaryColor = invoiceConfig.theme?.primaryColor || "#581825";
  const cardHeaderBg = invoiceConfig.theme?.cardHeaderBg || "#F5EAE6";
  const tableHeaderBg = invoiceConfig.theme?.tableHeaderBg || "#581825";
  const grandTotalBg = invoiceConfig.theme?.grandTotalBg || "#581825";
  const footerBarBg = invoiceConfig.theme?.footerBarBg || "#581825";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>VIOLA - Tax Invoice #${orderNum}</title>
  <style>
    * { box-sizing: border-box; }
    @page {
      size: A4 portrait;
      margin: 8mm 10mm;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #eef0f3;
      color: #111111;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      line-height: 1.45;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      color-adjust: exact !important;
    }

    body {
      padding: 20px 14px;
      min-height: 100vh;
    }

    .action-bar {
      max-width: 820px;
      margin: 0 auto 14px auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 18px;
      border-radius: 9999px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      text-decoration: none;
      transition: all 0.15s ease;
    }
    .btn-back {
      background: #ffffff;
      color: #111111;
      border: 1px solid #d1d5db;
    }
    .btn-back:hover {
      background: #f3f4f6;
    }
    .btn-print {
      background: #111111;
      color: #ffffff;
      border: none;
    }
    .btn-print:hover {
      background: #000000;
    }

    /* A4 Paper Invoice Sheet (Full Height Coverage) */
    .invoice-sheet {
      max-width: 820px;
      min-height: 1080px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 12px;
      border: 1px solid #D5CEC5;
      box-shadow: 0 10px 30px -5px rgba(0, 0, 0, 0.08);
      padding: 24px 28px 0 28px;
      position: relative;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    /* WATERMARK LAYER */
    .watermark-container {
      position: absolute;
      top: ${watermarkTop};
      left: 50%;
      transform: translate(-50%, -50%) rotate(${invoiceConfig.watermark?.rotationDeg || 0}deg);
      width: ${watermarkWidth}%;
      pointer-events: none;
      user-select: none;
      -webkit-user-select: none;
      z-index: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: ${watermarkOpacity};
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    .watermark-container img {
      width: 100%;
      height: auto;
      display: block;
      pointer-events: none;
      user-select: none;
    }

    /* INVOICE CONTENT LAYER */
    .content-layer {
      position: relative;
      z-index: 10;
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    /* Section A: Header */
    .brand-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 12px;
      border-bottom: 1px solid #E5DDD5;
    }
    .logo-container {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .logo-img {
      width: ${invoiceConfig.header?.logoWidthPx || 96}px;
      height: auto;
      display: block;
    }
    .brand-title {
      font-family: Georgia, serif;
      font-size: 32px;
      letter-spacing: 0.25em;
      line-height: 1;
      color: ${primaryColor};
    }
    .brand-sub {
      font-size: 8.5px;
      text-transform: uppercase;
      letter-spacing: 0.18em;
      color: #6B7280;
      margin-top: 4px;
      font-weight: 500;
    }
    .tax-title {
      font-family: Georgia, serif;
      font-size: 22px;
      font-weight: bold;
      color: ${primaryColor};
      text-align: right;
      line-height: 1.1;
    }
    .tax-sub {
      font-size: 8.5px;
      color: #4B5563;
      text-align: right;
      margin-top: 2px;
    }
    .badge-original {
      display: inline-block;
      margin-top: 3px;
      padding: 2px 10px;
      border-radius: 4px;
      font-size: 8.5px;
      font-weight: bold;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      background: #F5EBE1;
      border: 1px solid #E5D7C9;
      color: ${primaryColor};
    }

    /* Section B: Company Info */
    .company-strip {
      display: grid;
      grid-template-columns: 7fr 5fr;
      gap: 16px;
      padding: 8px 0;
      border-bottom: 1px solid #E5DDD5;
      font-size: 10px;
      color: #374151;
    }
    .company-name {
      font-weight: bold;
      font-size: 11.5px;
      color: #111111;
      margin-bottom: 2px;
    }
    .contact-row {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-top: 4px;
      font-size: 9px;
      color: #4B5563;
    }

    /* Section C: Customer & Invoice Details */
    .cards-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-top: 10px;
    }
    .info-card {
      border: 1px solid #E5DDD5;
      border-radius: 8px;
      overflow: hidden;
      background: rgba(255, 255, 255, 0.85);
      font-size: 10px;
    }
    .card-header-bar {
      padding: 5px 12px;
      font-family: Georgia, serif;
      font-size: 10px;
      font-weight: bold;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      background: ${cardHeaderBg};
      color: ${primaryColor};
      border-bottom: 1px solid #E5DDD5;
    }
    .card-content {
      padding: 10px 12px;
      color: #374151;
      line-height: 1.5;
    }
    .details-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10px;
    }
    .details-table td {
      padding: 2px 0;
    }
    .details-label {
      color: #6B7280;
      width: 110px;
    }
    .details-colon {
      color: #9CA3AF;
      width: 14px;
      text-align: center;
    }
    .details-value {
      color: #111111;
    }
    .status-pill {
      display: inline-block;
      padding: 1px 8px;
      border-radius: 9999px;
      font-size: 9px;
      font-weight: bold;
      background: #DCFCE7;
      color: #15803D;
      text-transform: uppercase;
    }

    /* Section D: Product Table */
    .table-box {
      border: 1px solid #E5DDD5;
      border-radius: 8px;
      overflow: hidden;
      margin-top: 12px;
      background: transparent;
    }
    .product-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10px;
      background: transparent;
    }
    .product-table th {
      background: ${tableHeaderBg};
      color: #ffffff;
      font-size: 9px;
      font-weight: bold;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      padding: 8px 6px;
      border-right: 1px solid #6B2030;
    }
    .product-table th:last-child {
      border-right: none;
    }
    .product-table td {
      padding: 8px 6px;
      border-bottom: 1px solid #E5DDD5;
      border-right: 1px solid #E5DDD5;
      background: transparent !important;
    }
    .product-table td:last-child {
      border-right: none;
    }
    .item-sku {
      font-size: 8.5px;
      color: #6B7280;
      font-family: monospace;
      margin-top: 2px;
    }
    .table-footer-row td {
      background: rgba(250, 248, 245, 0.9) !important;
      border-top: 2px solid #111111;
      font-weight: bold;
      font-size: 9.5px;
    }

    /* Section F & G: GST Breakdown & Grand Total */
    .gst-totals-row {
      display: grid;
      grid-template-columns: 7fr 5fr;
      gap: 16px;
      margin-top: 12px;
    }
    .breakdown-box {
      border: 1px solid #E5DDD5;
      border-radius: 8px;
      padding: 10px 12px;
      background: rgba(255, 255, 255, 0.85);
      font-size: 9.5px;
    }
    .breakdown-title {
      font-family: Georgia, serif;
      font-size: 9.5px;
      font-weight: bold;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: ${primaryColor};
      margin-bottom: 6px;
    }
    .gst-mini-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 9px;
      background: transparent;
    }
    .gst-mini-table th {
      background: #FAF8F5;
      color: #4B5563;
      padding: 4px;
      border-top: 1px solid #E5DDD5;
      border-bottom: 1px solid #E5DDD5;
      font-size: 8px;
      font-weight: 600;
      text-transform: uppercase;
    }
    .gst-mini-table td {
      padding: 5px 4px;
      border-bottom: 1px solid #E5DDD5;
      background: transparent;
    }
    .amount-words-strip {
      margin-top: 8px;
      padding-top: 6px;
      border-top: 1px solid #E5DDD5;
      font-size: 9.5px;
    }

    .totals-card {
      border: 1px solid #E5DDD5;
      border-radius: 8px;
      padding: 10px 12px;
      background: rgba(255, 255, 255, 0.85);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .total-line {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 2.5px 0;
      font-size: 9.5px;
      color: #374151;
    }
    .grand-total-banner {
      background: ${grandTotalBg};
      color: #ffffff;
      border-radius: 8px;
      padding: 8px 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 10px;
    }
    .grand-total-label {
      font-family: Georgia, serif;
      font-size: 11px;
      font-weight: bold;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
    .grand-total-val {
      font-size: 16px;
      font-weight: bold;
      font-family: monospace;
      letter-spacing: -0.02em;
    }

    /* Section H: Terms, Warranty & Signature */
    .terms-sign-row {
      display: grid;
      grid-template-columns: 7fr 5fr;
      gap: 16px;
      margin-top: 12px;
      padding-top: 8px;
      border-top: 1px solid #E5DDD5;
      align-items: flex-end;
      font-size: 9px;
    }
    .terms-list {
      margin: 4px 0 0 0;
      padding-left: 16px;
      color: #4B5563;
      line-height: 1.5;
    }
    .signature-box {
      border: 1px solid #86EFAC;
      background: #F0FDF4;
      border-radius: 8px;
      padding: 6px 12px;
      display: inline-block;
      text-align: center;
      margin-top: 4px;
    }

    /* Bottom Bank Bar */
    .bank-bar {
      margin: 14px -28px 0 -28px;
      background: ${footerBarBg};
      color: #ffffff;
      padding: 8px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 9px;
      border-bottom-left-radius: 11px;
      border-bottom-right-radius: 11px;
    }

    @media print {
      body {
        background: #ffffff !important;
        padding: 0 !important;
      }
      .no-print {
        display: none !important;
      }
      .invoice-sheet {
        border: none !important;
        box-shadow: none !important;
        border-radius: 0 !important;
        padding: 4mm 6mm 0 6mm !important;
        width: 100% !important;
        max-width: 100% !important;
        min-height: 275mm !important;
        height: 275mm !important;
        display: flex !important;
        flex-direction: column !important;
        justify-content: space-between !important;
      }
      .watermark-container {
        display: flex !important;
        opacity: ${watermarkOpacity} !important;
      }
      .bank-bar {
        margin: 14px -6mm 0 -6mm !important;
        border-radius: 0 !important;
      }
    }
  </style>
</head>
<body>

  <!-- Top Action Toolbar -->
  <div class="action-bar no-print">
    <a href="/admin/orders" class="btn btn-back">
      &larr; Back to Orders
    </a>
    <div style="display: flex; gap: 10px;">
      <a href="/admin/settings/invoice" class="btn btn-back">
        ⚙ Customize Bill &amp; Signature
      </a>
      <button onclick="window.print()" class="btn btn-print">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="6 9 6 2 18 2 18 9"></polyline>
          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
          <rect x="6" y="14" width="12" height="8"></rect>
        </svg>
        Print / Save as PDF
      </button>
    </div>
  </div>

  <!-- A4 Paper GST Tax Invoice Document -->
  <div class="invoice-sheet">

    <!-- SECTION E: VIOLA WATERMARK LAYER (Background) -->
    <div class="watermark-container" aria-hidden="true">
      <img src="${watermarkSrc}" alt="" />
    </div>

    <!-- INVOICE CONTENT LAYER -->
    <div class="content-layer">

      <div>
        <!-- SECTION A: BRAND HEADER -->
        <div class="brand-header">
          <div class="logo-container">
            <img src="${invoiceConfig.header?.logoUrl || "/assets/viola_logo.svg"}" alt="VIOLA" class="logo-img" />
            <div>
              <div class="brand-title">${invoiceConfig.header?.brandName || "VIOLA"}</div>
              <div class="brand-sub">${invoiceConfig.header?.tagline || "PREMIUM AUDIO & ACOUSTIC RETAIL"}</div>
            </div>
          </div>
          <div>
            <div class="tax-title">${invoiceConfig.header?.title || "TAX INVOICE"}</div>
            <div class="tax-sub">${invoiceConfig.header?.statutoryReference || "(Issued under Rule 46 of CGST Rules, 2017)"}</div>
            <div style="text-align: right;">
              <span class="badge-original">${invoiceConfig.header?.badgeText || "ORIGINAL FOR RECIPIENT"}</span>
            </div>
          </div>
        </div>

        <!-- SECTION B: COMPANY INFORMATION -->
        <div class="company-strip">
          <div>
            <div class="company-name">${invoiceConfig.company?.legalEntity || "VIOLA AUDIO PRIVATE LIMITED"}</div>
            <div style="color: #4B5563;">${invoiceConfig.company?.studioAddress || "Acoustic Studio, Bandra West, Mumbai, Maharashtra 400050"}</div>
            <div style="color: #4B5563; font-family: monospace;">CIN: ${invoiceConfig.company?.cin || "U32109MH2023PTC401829"}</div>
            <div class="contact-row">
              <span>&#9742; ${invoiceConfig.company?.supportPhone || "+91 84240 34536"}</span>
              <span>&#9993; ${invoiceConfig.company?.supportEmail || "redefineaudio@gmail.com"}</span>
              <span>&#127760; ${invoiceConfig.company?.website || "www.violaaudio.in"}</span>
            </div>
          </div>
          <div style="text-align: right; border-left: 1px solid #E5DDD5; padding-left: 14px;">
            <div><span style="color: #6B7280;">GSTIN: </span><strong style="font-family: monospace;">${invoiceConfig.company?.gstin || "27AABCU9603R1ZM"}</strong></div>
            <div style="color: #4B5563;"><span style="color: #6B7280;">PAN: </span><span style="font-family: monospace;">${invoiceConfig.company?.pan || "AABCU9603R"}</span></div>
            <div style="color: #4B5563;">State: ${invoiceConfig.company?.state || "Maharashtra"} (Code: ${invoiceConfig.company?.stateCode || "27"})</div>
            <div style="color: #4B5563;">Place of Supply: ${placeOfSupply}</div>
          </div>
        </div>

        <!-- SECTION C: CUSTOMER & INVOICE DETAILS -->
        <div class="cards-row">
          <!-- Card 1: BILL TO (RECEIVER) -->
          <div class="info-card">
            <div class="card-header-bar">&#128100; ${invoiceConfig.customerLabels?.billToHeader || "BILL TO (RECEIVER)"}</div>
            <div class="card-content">
              <div style="font-weight: bold; font-size: 11px; color: #111111;">${customerName}</div>
              <div style="color: #4B5563;">
                ${line1},<br />
                ${line2 ? `${line2}, ` : ""}${city}, ${state} - ${pincode}
              </div>
              <div style="margin-top: 3px; color: #4B5563;">
                Phone: ${customerPhone} &nbsp;|&nbsp; Email: ${order.email || customerPhone + "@customer.violaaudio.in"}
              </div>
              <div style="color: #4B5563;">
                State: ${state} (Code: ${stateCode})
              </div>
              <div style="color: #4B5563;">
                GSTIN: <span style="font-weight: 500; color: #111111;">${invoiceConfig.customerLabels?.customerCategoryDefault || "Unregistered (Consumer)"}</span>
              </div>
            </div>
          </div>

          <!-- Card 2: INVOICE DETAILS -->
          <div class="info-card">
            <div class="card-header-bar">&#128196; ${invoiceConfig.customerLabels?.invoiceDetailsHeader || "INVOICE DETAILS"}</div>
            <div class="card-content">
              <table class="details-table">
                <tr>
                  <td class="details-label">Invoice Number</td>
                  <td class="details-colon">:</td>
                  <td class="details-value" style="font-family: monospace; font-weight: bold;">${invoiceNum}</td>
                </tr>
                <tr>
                  <td class="details-label">Invoice Date</td>
                  <td class="details-colon">:</td>
                  <td class="details-value">${placedDate}</td>
                </tr>
                <tr>
                  <td class="details-label">Order Reference</td>
                  <td class="details-colon">:</td>
                  <td class="details-value" style="font-weight: bold;">#${orderNum}</td>
                </tr>
                <tr>
                  <td class="details-label">Place of Supply</td>
                  <td class="details-colon">:</td>
                  <td class="details-value">${placeOfSupply}</td>
                </tr>
                <tr>
                  <td class="details-label">Reverse Charge</td>
                  <td class="details-colon">:</td>
                  <td class="details-value">${invoiceConfig.customerLabels?.reverseChargeDefault || "No"}</td>
                </tr>
                <tr>
                  <td class="details-label">Payment Method</td>
                  <td class="details-colon">:</td>
                  <td class="details-value" style="text-transform: uppercase; font-weight: bold;">${order.payment_method || "RAZORPAY"}</td>
                </tr>
                <tr>
                  <td class="details-label">Payment Status</td>
                  <td class="details-colon">:</td>
                  <td class="details-value">
                    <span class="status-pill">${order.payment_status || "PAID"}</span>
                  </td>
                </tr>
              </table>
            </div>
          </div>
        </div>

        <!-- SECTION D: PRODUCT TABLE -->
        <div class="table-box">
          <table class="product-table">
            <thead>
              <tr>
                <th style="width: 32px; text-align: center;">#</th>
                <th style="text-align: left; padding-left: 10px;">DESCRIPTION OF GOODS</th>
                <th style="width: 50px; text-align: center;">HSN</th>
                <th style="width: 40px; text-align: center;">QTY</th>
                <th style="width: 90px; text-align: right;">RATE (₹)</th>
                <th style="width: 95px; text-align: right;">TAXABLE VALUE (₹)</th>
                ${!isInterState ? `
                  <th style="width: 75px; text-align: right;">CGST (9%) (₹)</th>
                  <th style="width: 75px; text-align: right;">SGST (9%) (₹)</th>
                ` : `
                  <th style="width: 95px; text-align: right;">IGST (18%) (₹)</th>
                `}
                <th style="width: 100px; text-align: right; padding-right: 10px;">TOTAL (₹)</th>
              </tr>
            </thead>
            <tbody>
              ${computedItems
                .map(
                  (item: any) => `
              <tr>
                <td style="text-align: center; color: #6B7280; font-weight: 500;">${item.sr}</td>
                <td style="text-align: left; padding-left: 10px;">
                  <div style="font-weight: bold; color: #111111; font-size: 10.5px;">${item.primaryTitle}</div>
                  ${item.secondaryTitle ? `<div style="font-size: 10px; color: #374151; font-weight: 500;">${item.secondaryTitle}</div>` : ""}
                  <div class="item-sku">SKU: ${item.sku}</div>
                </td>
                <td style="text-align: center; font-family: monospace; color: #4B5563;">${item.hsnCode}</td>
                <td style="text-align: center; font-weight: bold; color: #111111;">${item.qty}</td>
                <td style="text-align: right; color: #111111;">${formatINR(item.unitPrice)}</td>
                <td style="text-align: right; font-weight: bold; color: #111111;">${formatINR(item.taxableValue)}</td>
                ${!isInterState ? `
                  <td style="text-align: right; color: #374151;">${formatINR(item.cgst)}</td>
                  <td style="text-align: right; color: #374151;">${formatINR(item.sgst)}</td>
                ` : `
                  <td style="text-align: right; color: #374151;">${formatINR(item.igst)}</td>
                `}
                <td style="text-align: right; font-weight: bold; color: #111111; padding-right: 10px;">${formatINR(item.lineTotal)}</td>
              </tr>
              `
                )
                .join("")}
            </tbody>
            <tfoot>
              <tr class="table-footer-row">
                <td colspan="3" style="text-align: right; text-transform: uppercase; letter-spacing: 0.05em; padding-right: 10px;">
                  TOTAL ITEMS: ${computedItems.length}
                </td>
                <td style="text-align: center; color: #111111;">${totalQty}</td>
                <td></td>
                <td style="text-align: right; color: #111111;">${formatINR(totalTaxable)}</td>
                ${!isInterState ? `
                  <td style="text-align: right; color: #374151;">${formatINR(totalCgst)}</td>
                  <td style="text-align: right; color: #374151;">${formatINR(totalSgst)}</td>
                ` : `
                  <td style="text-align: right; color: #374151;">${formatINR(totalIgst)}</td>
                `}
                <td style="text-align: right; color: #111111; padding-right: 10px; font-size: 12px;">${formatINR(totalAmount)}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <!-- SECTION F & G: GST BREAKDOWN & GRAND TOTAL -->
        <div class="gst-totals-row">
          <!-- Left: GST Breakdown Table -->
          <div class="breakdown-box">
            <div class="breakdown-title">
              ${!isInterState
                ? "GST TAX BREAKDOWN (INTRA-STATE: MAHARASHTRA 27)"
                : `GST TAX BREAKDOWN (INTER-STATE: ${state.toUpperCase()})`}
            </div>
            <table class="gst-mini-table">
              <thead>
                <tr>
                  <th style="text-align: left;">HSN/SAC</th>
                  <th style="text-align: right;">TAXABLE VALUE (₹)</th>
                  ${!isInterState ? `
                    <th style="text-align: right;">CGST (9%) (₹)</th>
                    <th style="text-align: right;">SGST (9%) (₹)</th>
                  ` : `
                    <th style="text-align: right;">IGST (18%) (₹)</th>
                  `}
                  <th style="text-align: right; font-weight: bold; color: #111111;">TOTAL TAX (₹)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style="font-family: monospace; color: #374151;">8518</td>
                  <td style="text-align: right; font-weight: 500; color: #111111;">${formatINR(totalTaxable)}</td>
                  ${!isInterState ? `
                    <td style="text-align: right; color: #4B5563;">${formatINR(totalCgst)}</td>
                    <td style="text-align: right; color: #4B5563;">${formatINR(totalSgst)}</td>
                  ` : `
                    <td style="text-align: right; color: #4B5563;">${formatINR(totalIgst)}</td>
                  `}
                  <td style="text-align: right; font-weight: bold; color: #111111;">${formatINR(totalTax)}</td>
                </tr>
              </tbody>
            </table>
            <div class="amount-words-strip">
              <strong style="color: #111111;">Amount in Words:</strong><br />
              <span style="color: #111111; font-weight: bold; text-transform: capitalize;">${amountInWords}</span>
            </div>
          </div>

          <!-- Right: Summary & Solid Burgundy Grand Total Banner -->
          <div class="totals-card">
            <div>
              <div class="total-line">
                <span style="color: #6B7280;">Total Taxable Value</span>
                <strong style="color: #111111;">${formatINR(totalTaxable)}</strong>
              </div>
              ${!isInterState ? `
                <div class="total-line">
                  <span style="color: #6B7280;">Central GST (CGST @ 9%)</span>
                  <span>${formatINR(totalCgst)}</span>
                </div>
                <div class="total-line">
                  <span style="color: #6B7280;">State GST (SGST @ 9%)</span>
                  <span>${formatINR(totalSgst)}</span>
                </div>
              ` : `
                <div class="total-line">
                  <span style="color: #6B7280;">Integrated GST (IGST @ 18%)</span>
                  <span>${formatINR(totalIgst)}</span>
                </div>
              `}
              <div class="total-line" style="border-top: 1px solid #E5DDD5; padding-top: 4px; margin-top: 2px;">
                <span style="color: #6B7280;">Shipping &amp; Insurance</span>
                <strong style="color: #15803D; text-transform: uppercase;">
                  ${order.shipping_fee && order.shipping_fee > 0 ? formatINR(order.shipping_fee) : "FREE"}
                </strong>
              </div>
            </div>

            <!-- Grand Total Pill Box -->
            <div class="grand-total-banner">
              <span class="grand-total-label">Grand Total (INR)</span>
              <span class="grand-total-val">${formatINR(totalAmount)}</span>
            </div>
          </div>
        </div>

      </div>

      <!-- SECTION H: TERMS, WARRANTY & VERIFIED DIGITAL SIGNATURE -->
      <div>
        <div class="terms-sign-row">
          <div>
            <strong style="color: #111111; text-transform: uppercase;">
              &#128196; ${invoiceConfig.declaration?.termsHeading || "TERMS & WARRANTY CONDITIONS:"}
            </strong>
            <ul class="terms-list">
              <li>${invoiceConfig.declaration?.bullet1 || "We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct."}</li>
              <li>${invoiceConfig.declaration?.bullet2 || "Covered under 1-Year Official Manufacturer Brand Warranty. Computer-generated tax invoice."}</li>
            </ul>
          </div>

          <div style="text-align: right;">
            <div style="font-weight: bold; color: #111111;">
              ${invoiceConfig.signature?.forEntityText || `For ${invoiceConfig.company?.legalEntity || "VIOLA AUDIO PRIVATE LIMITED"}`}
            </div>

            ${invoiceConfig.signature?.enabled ? `
            <div class="signature-box">
              ${invoiceConfig.signature.signatureImageUrl ? `
                <img src="${invoiceConfig.signature.signatureImageUrl}" alt="Signature" style="height: 32px; max-width: 120px; object-fit: contain; margin: 0 auto;" />
              ` : `
                <div style="color: #15803D; font-weight: bold; font-size: 9px; margin-bottom: 2px;">
                  &#10004; ${invoiceConfig.signature.signedDateText || "Digitally Signed"}
                </div>
                <div style="font-weight: bold; color: #111111; font-size: 9.5px;">${invoiceConfig.signature.signatoryName || "Harsh Shah"}</div>
                <div style="font-size: 8px; color: #6B7280;">${invoiceConfig.signature.designation || "Authorised Signatory"}</div>
              `}
            </div>
            ` : ""}

            <div style="font-size: 7.5px; color: #9CA3AF; font-style: italic; margin-top: 3px;">
              ${invoiceConfig.signature?.statutoryActText || "Registered under Central Goods and Services Tax Act 2017"}
            </div>
          </div>
        </div>

        <!-- SECTION H (BOTTOM): FULL-WIDTH SOLID BURGUNDY BANK BAR -->
        ${invoiceConfig.bankDetails?.showBottomBar !== false ? `
        <div class="bank-bar">
          <div style="display: flex; align-items: center; gap: 18px;">
            <span style="font-family: Georgia, serif; font-weight: bold; letter-spacing: 0.08em; text-transform: uppercase; color: #C9A227;">
              &#127963; Bank: ${invoiceConfig.bankDetails?.bankName || "HDFC Bank Ltd"}
            </span>
            <span style="opacity: 0.4;">|</span>
            <span style="font-family: monospace;">A/C: <strong>${invoiceConfig.bankDetails?.accountNo || "50288884727184"}</strong></span>
            <span style="opacity: 0.4;">|</span>
            <span style="font-family: monospace;">IFSC: <strong>${invoiceConfig.bankDetails?.ifsc || "HDFC0000084"}</strong></span>
          </div>

          <div style="opacity: 0.5;">
            <svg width="60" height="12" viewBox="0 0 60 12" fill="none">
              <path d="M1 6C10 0 18 12 28 6C38 0 48 12 59 6" stroke="#C9A227" stroke-width="1.2" stroke-linecap="round"/>
            </svg>
          </div>
        </div>
        ` : ""}

      </div>

    </div>
  </div>

</body>
</html>`;

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
    },
  });
}
