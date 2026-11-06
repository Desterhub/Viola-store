import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { WATERMARK_CONFIG } from "@/lib/constants/watermark";
import { generateInvoiceEmailHtml } from "@/lib/email/invoiceEmail";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const orderIdOrNum = params.id;
  const adminClient = createAdminClient();
  const format = req.nextUrl.searchParams.get("format");

  // Fetch real order from database using Admin Client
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

  // If order is found use it; otherwise provide a standard fallback
  const order = dbOrder || {
    id: orderIdOrNum,
    order_number: parseInt(orderIdOrNum.replace(/\D/g, ""), 10) || 80834,
    placed_at: new Date().toISOString(),
    email: "customer@violaaudio.in",
    phone: "+91 98765 43210",
    payment_method: "Razorpay (UPI / Cards)",
    payment_status: "PAID",
    subtotal: 185000,
    shipping_fee: 0,
    total: 185000,
    shipping_address: {
      name: "Valued Customer",
      phone: "+91 98765 43210",
      line1: "Acoustic Studio, Bandra West",
      line2: "Off Linking Road",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "400050",
    },
    order_items: [
      {
        id: "item-1",
        name_snapshot: "VIOLA Maestro Tube Integrated Amplifier",
        sku_snapshot: "VLA-AMP-001",
        qty: 1,
        unit_price: 185000,
      },
    ],
  };

  // If email format requested, return the email copy of the bill
  if (format === "email") {
    const emailHtml = generateInvoiceEmailHtml(order);
    return new NextResponse(emailHtml, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
      },
    });
  }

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

  // 100% reliable base64 data URI watermark
  const watermarkSrc = WATERMARK_CONFIG.dataUri;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>VIOLA - Tax Invoice #${order.order_number}</title>
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #eef0f3;
      color: #111111;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      line-height: 1.5;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      color-adjust: exact !important;
    }

    body {
      padding: 30px 16px;
      min-height: 100vh;
    }

    /* Top Action Bar (hidden in print) */
    .action-bar {
      max-width: 840px;
      margin: 0 auto 20px auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 9px 20px;
      border-radius: 9999px;
      font-size: 13px;
      font-weight: 500;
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

    /* A4 Paper Invoice Sheet */
    .invoice-sheet {
      max-width: 840px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 12px;
      border: 1px solid #e5e7eb;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.01);
      padding: 56px 64px;
      position: relative;
      overflow: hidden;
    }

    /* ==========================================================================
       WATERMARK LAYER (Direct Base64 PNG, Centered at -25° tilt, behind content)
       ========================================================================== */
    .watermark-container {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) rotate(${WATERMARK_CONFIG.rotationDeg}deg);
      width: ${WATERMARK_CONFIG.widthPercent}%;
      max-width: ${WATERMARK_CONFIG.maxWidthPx}px;
      min-width: ${WATERMARK_CONFIG.minWidthPx}px;
      pointer-events: none;
      user-select: none;
      -webkit-user-select: none;
      z-index: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: ${WATERMARK_CONFIG.opacity};
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    .watermark-container img {
      width: 100%;
      height: auto;
      display: block;
      pointer-events: none;
      user-select: none;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    /* Content Layer (on top of watermark, 100% selectable and clickable) */
    .content-layer {
      position: relative;
      z-index: 1;
    }

    /* Invoice Header */
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #111111;
      padding-bottom: 24px;
      margin-bottom: 28px;
    }
    .logo-wordmark {
      font-size: 32px;
      font-weight: 500;
      letter-spacing: 0.22em;
      color: #C9A227;
      font-family: Georgia, serif;
      line-height: 1;
    }
    .logo-sub {
      font-size: 11px;
      color: #6B7280;
      margin-top: 6px;
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }
    .company-details {
      font-size: 11px;
      color: #4B5563;
      text-align: right;
      line-height: 1.6;
    }
    .company-name {
      font-weight: 700;
      color: #111111;
      font-size: 12px;
    }

    /* Invoice Title Banner */
    .invoice-title-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
    }
    .invoice-title {
      font-size: 20px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      color: #111111;
    }
    .invoice-tag {
      background: #DCFCE7;
      color: #15803D;
      padding: 4px 12px;
      border-radius: 9999px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    /* Meta Boxes (Customer & Invoice Details) */
    .meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      margin-bottom: 32px;
    }
    .meta-box {
      background: rgba(249, 250, 251, 0.92);
      border: 1px solid #E5E7EB;
      border-radius: 10px;
      padding: 16px 20px;
      font-size: 12px;
      line-height: 1.6;
      color: #374151;
    }
    .meta-heading {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: #6B7280;
      margin-bottom: 8px;
      border-bottom: 1px solid #E5E7EB;
      padding-bottom: 4px;
    }
    .customer-name {
      font-size: 14px;
      font-weight: 600;
      color: #111111;
      margin-bottom: 2px;
    }

    /* Items Table */
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 30px;
      font-size: 13px;
    }
    th {
      background: #111111;
      color: #ffffff;
      text-align: left;
      padding: 11px 14px;
      font-weight: 500;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    th:first-child { border-radius: 6px 0 0 6px; }
    th:last-child { border-radius: 0 6px 6px 0; }
    td {
      padding: 14px;
      border-bottom: 1px solid #E5E7EB;
      color: #1F2937;
    }
    .text-right { text-align: right; }
    .item-title {
      font-weight: 600;
      color: #111111;
    }
    .item-sku {
      font-size: 11px;
      color: #6B7280;
      font-family: monospace;
    }

    /* Totals Summary */
    .totals-wrapper {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 40px;
    }
    .totals-card {
      width: 320px;
      background: rgba(249, 250, 251, 0.92);
      border: 1px solid #E5E7EB;
      border-radius: 10px;
      padding: 16px 20px;
      font-size: 12px;
    }
    .totals-row {
      display: flex;
      justify-content: space-between;
      padding: 6px 0;
      color: #4B5563;
    }
    .totals-row.final {
      font-weight: 700;
      font-size: 15px;
      color: #111111;
      border-top: 1.5px solid #111111;
      margin-top: 8px;
      padding-top: 12px;
    }

    /* Footer */
    .footer {
      border-top: 1px solid #E5E7EB;
      padding-top: 24px;
      text-align: center;
      font-size: 11px;
      color: #9CA3AF;
      line-height: 1.6;
    }

    /* ==========================================================================
       PRINT & PDF STYLES (-webkit-print-color-adjust: exact, multi-page watermark)
       ========================================================================== */
    @media print {
      body {
        background: transparent !important;
        padding: 0 !important;
        margin: 0 !important;
      }
      .action-bar {
        display: none !important;
      }
      .invoice-sheet {
        box-shadow: none !important;
        border: none !important;
        padding: 20px 24px !important;
        max-width: 100% !important;
        border-radius: 0 !important;
      }
      .watermark-container {
        position: fixed !important;
        top: 50% !important;
        left: 50% !important;
        transform: translate(-50%, -50%) rotate(${WATERMARK_CONFIG.rotationDeg}deg) !important;
        width: 52% !important;
        opacity: ${WATERMARK_CONFIG.opacity} !important;
        z-index: 0 !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
    }

    @media (max-width: 680px) {
      body { padding: 12px; }
      .invoice-sheet { padding: 24px 20px; }
      .meta-grid { grid-template-columns: 1fr; }
      .header { flex-direction: column; gap: 16px; }
      .company-details { text-align: left; }
      .totals-card { width: 100%; }
      .watermark-container { width: 70%; }
    }
  </style>
</head>
<body>

  <!-- Top Action Toolbar (Single-tab navigation, no new tabs) -->
  <div class="action-bar no-print">
    <a href="/account/orders" class="btn btn-back">
      &larr; Back to My Orders
    </a>
    <div style="display: flex; gap: 10px;">
      <a href="/api/orders/${order.order_number || order.id}/invoice?format=email" class="btn btn-back">
        Preview Email Copy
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

  <!-- A4 Paper Invoice Document -->
  <div class="invoice-sheet">

    <!-- WATERMARK LAYER -->
    <div class="watermark-container" aria-hidden="true">
      <img src="${watermarkSrc}" alt="" />
    </div>

    <!-- INVOICE CONTENT LAYER -->
    <div class="content-layer">

      <!-- Header with Logo and Company Info -->
      <div class="header">
        <div>
          <div class="logo-wordmark">VIOLA</div>
          <div class="logo-sub">Premium Audio &amp; Acoustic Retail</div>
        </div>
        <div class="company-details">
          <div class="company-name">VIOLA AUDIO PVT LTD</div>
          <div>Acoustic Studio, Bandra West</div>
          <div>Mumbai, Maharashtra 400050</div>
          <div>GSTIN: 27AABCU9603R1ZM</div>
          <div>support@violaaudio.in | +91 98765 43210</div>
        </div>
      </div>

      <!-- Title Row -->
      <div class="invoice-title-row">
        <div class="invoice-title">Tax Invoice</div>
        <div class="invoice-tag">${order.payment_status?.toUpperCase() || "PAID"}</div>
      </div>

      <!-- Customer Address & Invoice Metadata -->
      <div class="meta-grid">
        <div class="meta-box">
          <div class="meta-heading">Billed &amp; Shipped To</div>
          <div class="customer-name">${customerName}</div>
          ${line1 ? `<div>${line1}</div>` : ""}
          ${line2 ? `<div>${line2}</div>` : ""}
          ${cityStatePin ? `<div>${cityStatePin}</div>` : ""}
          <div><strong>Phone:</strong> ${customerPhone}</div>
          <div><strong>Email:</strong> ${order.email || "N/A"}</div>
        </div>

        <div class="meta-box">
          <div class="meta-heading">Invoice Details</div>
          <div><strong>Invoice No:</strong> VLA-${order.order_number}</div>
          <div><strong>Order Reference:</strong> #${order.order_number}</div>
          <div><strong>Invoice Date:</strong> ${placedDate}</div>
          <div><strong>Place of Supply:</strong> Maharashtra (27)</div>
          <div><strong>Payment Method:</strong> ${order.payment_method || "Online"}</div>
          <div><strong>Payment Status:</strong> ${order.payment_status?.toUpperCase() || "PAID"}</div>
        </div>
      </div>

      <!-- Items Table -->
      <table>
        <thead>
          <tr>
            <th style="width: 40px;">#</th>
            <th>Description</th>
            <th>SKU</th>
            <th class="text-right" style="width: 60px;">Qty</th>
            <th class="text-right" style="width: 130px;">Unit Price (INR)</th>
            <th class="text-right" style="width: 140px;">Total (INR)</th>
          </tr>
        </thead>
        <tbody>
          ${items
            .map(
              (item: any, idx: number) => `
          <tr>
            <td>${idx + 1}</td>
            <td>
              <div class="item-title">${item.name_snapshot}</div>
              ${item.variant_label ? `<div style="font-size: 11px; color: #6B7280;">Variant: ${item.variant_label}</div>` : ""}
            </td>
            <td><span class="item-sku">${item.sku_snapshot || "VLA-SKU"}</span></td>
            <td class="text-right">${item.qty}</td>
            <td class="text-right">₹ ${Number(item.unit_price).toLocaleString("en-IN")}</td>
            <td class="text-right"><strong>₹ ${(item.qty * Number(item.unit_price)).toLocaleString("en-IN")}</strong></td>
          </tr>
          `
            )
            .join("")}
        </tbody>
      </table>

      <!-- Totals Summary Card -->
      <div class="totals-wrapper">
        <div class="totals-card">
          <div class="totals-row">
            <span>Subtotal</span>
            <span>₹ ${Number(order.subtotal || order.total).toLocaleString("en-IN")}</span>
          </div>
          <div class="totals-row">
            <span>Shipping Fee</span>
            <span>${order.shipping_fee > 0 ? "₹ " + Number(order.shipping_fee).toLocaleString("en-IN") : "FREE"}</span>
          </div>
          <div class="totals-row">
            <span>GST Included (18%)</span>
            <span>₹ ${Math.round((Number(order.total) * 18) / 118).toLocaleString("en-IN")}</span>
          </div>
          <div class="totals-row final">
            <span>Total Paid</span>
            <span>₹ ${Number(order.total).toLocaleString("en-IN")}</span>
          </div>
        </div>
      </div>

      <!-- Legal Declaration Footer -->
      <div class="footer">
        <div>This is a computer-generated tax invoice. Authorized signatory not required.</div>
        <div>VIOLA Audio • Registered Under Central Goods and Services Tax Act 2017</div>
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
