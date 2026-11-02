import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const orderIdOrNum = params.id;
  const supabase = await createClient();

  // Fetch real order from database
  let orderQuery = supabase
    .from("orders")
    .select("*, order_items(*)");

  if (orderIdOrNum.length > 20) {
    orderQuery = orderQuery.eq("id", orderIdOrNum);
  } else {
    const num = parseInt(orderIdOrNum.replace(/\D/g, ""), 10);
    orderQuery = orderQuery.eq("order_number", num || 0);
  }

  const { data: order, error } = await orderQuery.maybeSingle();

  if (error || !order) {
    return new NextResponse("Order invoice not found", { status: 404 });
  }

  const shippingAddr = (order.shipping_address as any) || {};
  const customerName = shippingAddr.name || order.email?.split("@")[0] || "Valued Customer";
  const customerPhone = shippingAddr.phone || order.phone || "—";
  const addressLine = [
    shippingAddr.line1,
    shippingAddr.line2,
    shippingAddr.city,
    shippingAddr.state ? `${shippingAddr.state} ${shippingAddr.pincode || ""}` : shippingAddr.pincode,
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

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>VIOLA - Tax Invoice #${order.order_number}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 40px; color: #111; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111; padding-bottom: 20px; }
    .logo { font-size: 28px; font-weight: 600; letter-spacing: 0.15em; color: #C9A227; }
    .company { font-size: 12px; color: #555; text-align: right; }
    .title { text-align: center; font-size: 18px; font-weight: bold; margin: 24px 0 16px; text-transform: uppercase; letter-spacing: 1px; }
    .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; font-size: 13px; margin-bottom: 30px; }
    .meta-box { background: #f9f9f9; padding: 16px; border-radius: 8px; border: 1px solid #eee; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 30px; font-size: 13px; }
    th { background: #111; color: #fff; text-align: left; padding: 10px 12px; font-weight: 500; font-size: 12px; }
    td { padding: 12px; border-bottom: 1px solid #e5e7eb; }
    .text-right { text-align: right; }
    .totals { margin-left: auto; width: 300px; font-size: 13px; }
    .totals-row { display: flex; justify-content: space-between; padding: 6px 0; }
    .totals-row.final { font-weight: bold; font-size: 15px; border-top: 1px solid #111; margin-top: 6px; padding-top: 10px; }
    .footer { margin-top: 60px; font-size: 11px; color: #888; text-align: center; border-top: 1px solid #e5e7eb; padding-top: 20px; }
    @media print {
      body { margin: 0; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom: 20px; text-align: right;">
    <button onclick="window.print()" style="background: #111; color: #fff; border: none; padding: 8px 16px; border-radius: 20px; cursor: pointer; font-size: 12px;">Print / Save as PDF</button>
  </div>

  <div class="header">
    <div>
      <div class="logo">VIOLA</div>
      <p style="font-size: 12px; color: #666; margin: 4px 0 0;">Premium Audio & Acoustic Retail</p>
    </div>
    <div class="company">
      <strong>VIOLA AUDIO PVT LTD</strong><br>
      Acoustic Studio, Bandra West<br>
      Mumbai, Maharashtra 400050<br>
      GSTIN: 27AABCU9603R1ZM<br>
      support@violaaudio.in | +91 98765 43210
    </div>
  </div>

  <div class="title">Original Tax Invoice</div>

  <div class="meta-grid">
    <div class="meta-box">
      <strong>Billed & Shipped To:</strong><br>
      ${customerName}<br>
      ${addressLine || "Digital Delivery / Studio Pickup"}<br>
      Phone: ${customerPhone}<br>
      Email: ${order.email || "N/A"}
    </div>
    <div class="meta-box">
      <strong>Invoice Details:</strong><br>
      Invoice No: VLA-${order.order_number}<br>
      Order Reference: #${order.order_number}<br>
      Date: ${placedDate}<br>
      Place of Supply: Maharashtra (27)<br>
      Payment Method: ${order.payment_method || "Online"}<br>
      Payment Status: ${order.payment_status?.toUpperCase() || "PAID"}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Description</th>
        <th>SKU</th>
        <th class="text-right">Qty</th>
        <th class="text-right">Unit Price (INR)</th>
        <th class="text-right">Total (INR)</th>
      </tr>
    </thead>
    <tbody>
      ${items
        .map(
          (item: any, idx: number) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${item.name_snapshot}</strong></td>
        <td>${item.sku_snapshot || "VLA-SKU"}</td>
        <td class="text-right">${item.qty}</td>
        <td class="text-right">₹ ${Number(item.unit_price).toLocaleString("en-IN")}</td>
        <td class="text-right">₹ ${(item.qty * Number(item.unit_price)).toLocaleString("en-IN")}</td>
      </tr>
      `
        )
        .join("")}
    </tbody>
  </table>

  <div class="totals">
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

  <div class="footer">
    <p>This is a computer-generated tax invoice. Authorized signatory not required.</p>
    <p>VIOLA Audio • Registered Under Central Goods and Services Tax Act 2017</p>
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
    },
  });
}
