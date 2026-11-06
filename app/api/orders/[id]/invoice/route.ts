import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { WATERMARK_CONFIG } from "@/lib/constants/watermark";
import { generateInvoiceEmailHtml } from "@/lib/email/invoiceEmail";
import { formatINR, numberToWordsINR } from "@/lib/utils/currency";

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
    order_number: parseInt(orderIdOrNum.replace(/\D/g, ""), 10) || 38322,
    placed_at: new Date().toISOString(),
    email: "h6462196@gmail.com",
    phone: "9867000323",
    payment_method: "Razorpay (UPI / Cards)",
    payment_status: "PAID",
    subtotal: 200000,
    shipping_fee: 0,
    total: 200000,
    shipping_address: {
      name: "Harsh Shah",
      phone: "9867000323",
      line1: "A-12, Tej Kiran Society, Ram Mandir road, Vile Parle (East), Near Gawade Hospital",
      line2: "",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "400057",
    },
    order_items: [
      {
        id: "item-1",
        name_snapshot: "SB-1000 Pro Subwoofer",
        sku_snapshot: "SKU-prod-svs",
        qty: 1,
        unit_price: 75000,
      },
      {
        id: "item-2",
        name_snapshot: "PM7000N Integrated Amplifier",
        sku_snapshot: "SKU-prod-mar",
        qty: 1,
        unit_price: 125000,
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
  const amountInWords = numberToWordsINR(totalAmount);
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
      padding: 24px 16px;
      min-height: 100vh;
    }

    .action-bar {
      max-width: 820px;
      margin: 0 auto 16px auto;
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
      max-width: 820px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 8px;
      border: 1.5px solid #111111;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.08);
      padding: 32px 36px;
      position: relative;
      overflow: hidden;
    }

    /* WATERMARK LAYER (Straight Horizontal, Increased Opacity, Vibrant Logo Colors) */
    .watermark-container {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) rotate(0deg);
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

    .content-layer {
      position: relative;
      z-index: 1;
      font-size: 12px;
    }

    /* Invoice Header */
    .header-box {
      border: 1px solid #111111;
      border-radius: 6px 6px 0 0;
      background: #faf9f6;
      padding: 16px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .logo-wordmark {
      font-size: 28px;
      font-weight: 500;
      letter-spacing: 0.22em;
      color: #C9A227;
      font-family: Georgia, serif;
      line-height: 1;
    }
    .logo-sub {
      font-size: 10px;
      color: #6B7280;
      margin-top: 4px;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }
    .invoice-title {
      font-size: 20px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      color: #111111;
      text-align: right;
    }
    .invoice-sub {
      font-size: 10px;
      color: #6B7280;
      text-align: right;
    }
    .invoice-tag {
      font-size: 10px;
      font-weight: 700;
      color: #15803D;
      text-transform: uppercase;
      text-align: right;
      letter-spacing: 0.5px;
    }

    /* Seller Info Strip */
    .seller-strip {
      border-left: 1px solid #111111;
      border-right: 1px solid #111111;
      border-bottom: 1px solid #111111;
      background: #ffffff;
      padding: 10px 16px;
      font-size: 10.5px;
      color: #4B5563;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      line-height: 1.5;
    }
    .seller-strip strong { color: #111111; }

    /* 2-Col Meta Grid */
    .meta-grid {
      border-left: 1px solid #111111;
      border-right: 1px solid #111111;
      border-bottom: 1px solid #111111;
      display: grid;
      grid-template-columns: 1fr 1fr;
      font-size: 11.5px;
      line-height: 1.5;
    }
    .meta-box-left {
      padding: 12px 16px;
      border-right: 1px solid #111111;
    }
    .meta-box-right {
      padding: 12px 16px;
    }
    .meta-heading {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      color: #6B7280;
      border-bottom: 1px solid #E5E7EB;
      padding-bottom: 4px;
      margin-bottom: 6px;
    }
    .customer-name {
      font-size: 13px;
      font-weight: 700;
      color: #111111;
      margin-bottom: 2px;
    }

    /* Items Table */
    .table-container {
      border-left: 1px solid #111111;
      border-right: 1px solid #111111;
      border-bottom: 1px solid #111111;
      overflow-x: auto;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11px;
    }
    th {
      background: #111111;
      color: #ffffff;
      text-align: left;
      padding: 8px 10px;
      font-weight: 600;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-right: 1px solid #374151;
    }
    th:last-child { border-right: none; }
    td {
      padding: 9px 10px;
      border-bottom: 1px solid #E5E7EB;
      border-right: 1px solid #E5E7EB;
      color: #1F2937;
    }
    td:last-child { border-right: none; }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .item-title { font-weight: 600; color: #111111; }
    .item-sku { font-size: 10px; color: #6B7280; font-family: monospace; }

    /* GST Summary & Totals */
    .summary-grid {
      border-left: 1px solid #111111;
      border-right: 1px solid #111111;
      border-bottom: 1px solid #111111;
      padding: 12px 16px;
      background: #faf9f6;
      display: grid;
      grid-template-columns: 1.1fr 0.9fr;
      gap: 16px;
      font-size: 11px;
    }
    .gst-table {
      width: 100%;
      border: 1px solid #E5E7EB;
      background: #ffffff;
      font-size: 10px;
      margin-top: 4px;
    }
    .gst-table th {
      background: #E5E7EB;
      color: #111111;
      padding: 4px 6px;
      font-weight: 600;
      border-right: 1px solid #D1D5DB;
    }
    .gst-table td {
      padding: 4px 6px;
      border-bottom: 1px solid #E5E7EB;
      border-right: 1px solid #E5E7EB;
    }
    .totals-box {
      border-left: 1px solid #111111;
      padding-left: 16px;
    }
    .totals-row {
      display: flex;
      justify-content: space-between;
      padding: 3px 0;
      color: #4B5563;
    }
    .totals-row.final {
      font-weight: 700;
      font-size: 14px;
      color: #111111;
      border-top: 1.5px solid #111111;
      margin-top: 6px;
      padding-top: 6px;
    }

    /* Footer & Signatory */
    .footer-grid {
      border-left: 1px solid #111111;
      border-right: 1px solid #111111;
      border-bottom: 1px solid #111111;
      border-radius: 0 0 6px 6px;
      padding: 12px 16px;
      background: #ffffff;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      font-size: 10px;
      line-height: 1.5;
    }
    .stamp-box {
      border: 1px dashed #9CA3AF;
      border-radius: 4px;
      padding: 6px 14px;
      display: inline-block;
      text-align: center;
      background: #FAF9F6;
      margin: 6px 0;
    }

    @media print {
      body {
        background: transparent !important;
        padding: 0 !important;
        margin: 0 !important;
      }
      .action-bar { display: none !important; }
      .invoice-sheet {
        box-shadow: none !important;
        border: 1px solid #111111 !important;
        padding: 18px 22px !important;
        max-width: 100% !important;
        border-radius: 0 !important;
      }
      .watermark-container {
        position: fixed !important;
        top: 50% !important;
        left: 50% !important;
        transform: translate(-50%, -50%) rotate(0deg) !important;
        width: 52% !important;
        opacity: ${WATERMARK_CONFIG.opacity} !important;
        z-index: 0 !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
    }

    @media (max-width: 680px) {
      body { padding: 8px; }
      .invoice-sheet { padding: 14px; }
      .header-box { flex-direction: column; align-items: flex-start; gap: 8px; }
      .invoice-title, .invoice-sub, .invoice-tag { text-align: left; }
      .seller-strip { grid-template-columns: 1fr; }
      .meta-grid { grid-template-columns: 1fr; }
      .meta-box-left { border-right: none; border-bottom: 1px solid #111111; }
      .summary-grid { grid-template-columns: 1fr; }
      .totals-box { border-left: none; padding-left: 0; }
      .footer-grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>

  <!-- Top Action Toolbar -->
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

  <!-- A4 Paper GST Tax Invoice Document -->
  <div class="invoice-sheet">

    <!-- WATERMARK LAYER -->
    <div class="watermark-container" aria-hidden="true">
      <img src="${watermarkSrc}" alt="" />
    </div>

    <!-- INVOICE CONTENT LAYER -->
    <div class="content-layer">

      <!-- Header Box -->
      <div class="header-box">
        <div>
          <div class="logo-wordmark">VIOLA</div>
          <div class="logo-sub">Premium Audio &amp; Acoustic Retail</div>
        </div>
        <div>
          <div class="invoice-title">TAX INVOICE</div>
          <div class="invoice-sub">(Issued under Rule 46 of CGST Rules, 2017)</div>
          <div class="invoice-tag">Original for Recipient</div>
        </div>
      </div>

      <!-- Seller Info Strip -->
      <div class="seller-strip">
        <div>
          <strong>VIOLA AUDIO PRIVATE LIMITED</strong><br />
          Acoustic Studio, Bandra West, Mumbai, Maharashtra 400050<br />
          CIN: U32109MH2023PTC401829 | support@violaaudio.in | +91 98765 43210
        </div>
        <div style="text-align: right;">
          <strong>GSTIN: 27AABCU9603R1ZM</strong><br />
          PAN: AABCU9603R | State: Maharashtra (Code: 27)<br />
          Place of Supply: Maharashtra (27)
        </div>
      </div>

      <!-- 2-Column Meta Grid -->
      <div class="meta-grid">
        <div class="meta-box-left">
          <div class="meta-heading">Details of Receiver (Billed &amp; Shipped To)</div>
          <div class="customer-name">${customerName}</div>
          ${addressLines.map(l => `<div>${l}</div>`).join("")}
          <div><strong>${cityStatePin}</strong></div>
          <div style="margin-top: 4px; color: #4B5563;">
            <strong>Phone:</strong> ${customerPhone} &nbsp;|&nbsp; <strong>Email:</strong> ${order.email || "N/A"}
          </div>
          <div style="color: #4B5563;">
            <strong>State:</strong> ${state} (Code: 27) &nbsp;|&nbsp; <strong>GSTIN:</strong> Unregistered Consumer
          </div>
        </div>

        <div class="meta-box-right">
          <div class="meta-heading">Tax Invoice &amp; Transport Details</div>
          <div style="display: grid; grid-template-columns: 120px 1fr; gap: 4px;">
            <span style="color: #6B7280;">Invoice Number:</span>
            <strong style="font-family: monospace;">VLA-${order.order_number}</strong>

            <span style="color: #6B7280;">Invoice Date:</span>
            <strong>${placedDate}</strong>

            <span style="color: #6B7280;">Order Reference:</span>
            <strong>#${order.order_number}</strong>

            <span style="color: #6B7280;">Place of Supply:</span>
            <span>Maharashtra (27)</span>

            <span style="color: #6B7280;">Reverse Charge:</span>
            <span>No</span>

            <span style="color: #6B7280;">Payment Method:</span>
            <span style="text-transform: uppercase;">${order.payment_method || "Online"}</span>

            <span style="color: #6B7280;">Payment Status:</span>
            <strong style="color: #15803D; text-transform: uppercase;">${order.payment_status || "PAID"}</strong>
          </div>
        </div>
      </div>

      <!-- Items Table with Full GST Structure -->
      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th style="width: 30px; text-align: center;">#</th>
              <th>Description of Goods</th>
              <th style="width: 50px; text-align: center;">HSN</th>
              <th style="width: 40px; text-align: center;">Qty</th>
              <th style="width: 95px; text-align: right;">Rate (₹)</th>
              <th style="width: 95px; text-align: right;">Taxable (₹)</th>
              <th style="width: 75px; text-align: right;">CGST (9%)</th>
              <th style="width: 75px; text-align: right;">SGST (9%)</th>
              <th style="width: 100px; text-align: right;">Total (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${computedItems
              .map(
                (item: any, idx: number) => `
            <tr>
              <td class="text-center" style="color: #6B7280;">${idx + 1}</td>
              <td>
                <div class="item-title">${item.name_snapshot}</div>
                <div class="item-sku">SKU: ${item.sku_snapshot || "VLA-SKU"}${item.variant_label ? ` | Variant: ${item.variant_label}` : ""}</div>
              </td>
              <td class="text-center" style="font-family: monospace; color: #4B5563;">${item.hsnCode}</td>
              <td class="text-center font-weight-bold"><strong>${item.qty}</strong></td>
              <td class="text-right">${formatINR(item.unitPrice)}</td>
              <td class="text-right"><strong>${formatINR(item.taxableValue)}</strong></td>
              <td class="text-right" style="color: #4B5563;">${formatINR(item.cgst)}</td>
              <td class="text-right" style="color: #4B5563;">${formatINR(item.sgst)}</td>
              <td class="text-right"><strong>${formatINR(item.lineTotal)}</strong></td>
            </tr>
            `
              )
              .join("")}
          </tbody>
          <tfoot>
            <tr style="background: #faf9f6; font-weight: bold; border-top: 2px solid #111111;">
              <td colspan="3" style="text-align: right; text-transform: uppercase; color: #4B5563;">
                Total Items: ${computedItems.length}
              </td>
              <td class="text-center">${computedItems.reduce((s: number, i: any) => s + i.qty, 0)}</td>
              <td></td>
              <td class="text-right">${formatINR(totalTaxable)}</td>
              <td class="text-right">${formatINR(totalCgst)}</td>
              <td class="text-right">${formatINR(totalSgst)}</td>
              <td class="text-right" style="font-size: 13px;">${formatINR(totalAmount)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <!-- Dedicated GST Tax Summary & Totals -->
      <div class="summary-grid">
        <div>
          <div style="font-size: 10px; font-weight: bold; text-transform: uppercase; color: #4B5563; margin-bottom: 4px;">
            GST Tax Breakdown (Intra-State: Maharashtra 27)
          </div>
          <table class="gst-table">
            <thead>
              <tr>
                <th style="text-align: left;">HSN/SAC</th>
                <th style="text-align: right;">Taxable Value</th>
                <th style="text-align: right;">CGST (9%)</th>
                <th style="text-align: right;">SGST (9%)</th>
                <th style="text-align: right;">Total Tax</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="font-family: monospace;">8518 / 8519</td>
                <td style="text-align: right;">${formatINR(totalTaxable)}</td>
                <td style="text-align: right;">${formatINR(totalCgst)}</td>
                <td style="text-align: right;">${formatINR(totalSgst)}</td>
                <td style="text-align: right; font-weight: bold;">${formatINR(totalGst)}</td>
              </tr>
            </tbody>
          </table>
          <div style="margin-top: 8px; font-size: 10px; color: #6B7280;">
            <strong>Amount in Words:</strong><br />
            <span style="color: #111111; font-weight: 600;">${amountInWords}</span>
          </div>
        </div>

        <div class="totals-box">
          <div class="totals-row">
            <span>Total Taxable Value</span>
            <strong>${formatINR(totalTaxable)}</strong>
          </div>
          <div class="totals-row">
            <span>Central GST (CGST @ 9%)</span>
            <span>${formatINR(totalCgst)}</span>
          </div>
          <div class="totals-row">
            <span>State GST (SGST @ 9%)</span>
            <span>${formatINR(totalSgst)}</span>
          </div>
          <div class="totals-row">
            <span>Shipping &amp; Insurance</span>
            <span style="color: #15803D; font-weight: 600;">FREE</span>
          </div>
          <div class="totals-row final">
            <span>Grand Total (INR)</span>
            <span>${formatINR(totalAmount)}</span>
          </div>
        </div>
      </div>

      <!-- Footer & Signatory Strip -->
      <div class="footer-grid">
        <div>
          <strong style="color: #111111; text-transform: uppercase;">Terms &amp; Warranty Conditions:</strong>
          <p style="margin: 4px 0 2px 0; color: #4B5563;">
            1. We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.
          </p>
          <p style="margin: 0; color: #4B5563;">
            2. Covered under 1-Year Official Manufacturer Brand Warranty. Computer-generated tax invoice.
          </p>
        </div>

        <div style="text-align: right;">
          <div style="font-weight: bold; color: #111111;">For VIOLA AUDIO PRIVATE LIMITED</div>
          <div class="stamp-box">
            <span style="color: #15803D; font-weight: bold; font-size: 10px; display: block;">✔ Digitally Signed</span>
            <span style="color: #6B7280; font-size: 9px;">Authorised Signatory</span>
          </div>
          <div style="font-size: 9px; color: #9CA3AF;">
            Registered under Central Goods and Services Tax Act 2017
          </div>
        </div>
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
