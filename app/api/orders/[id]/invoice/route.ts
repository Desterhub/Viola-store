import { NextRequest, NextResponse } from "next/server";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const orderNumber = params.id;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>VIOLA - Tax Invoice #${orderNumber}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 40px; color: #111; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111; padding-bottom: 20px; }
    .logo { font-size: 28px; font-weight: 600; letter-spacing: 0.15em; color: #C9A227; }
    .company { font-size: 12px; color: #555; text-align: right; }
    .title { text-align: center; font-size: 18px; font-weight: bold; margin: 24px 0 16px; text-transform: uppercase; letter-spacing: 1px; }
    .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; font-size: 13px; margin-bottom: 30px; }
    .meta-box { background: #f9f9f9; padding: 16px; border-radius: 8px; }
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
      Rahul Mehta<br>
      Flat 402, Signature Towers<br>
      Opposite Central Park, Mumbai 400050<br>
      Phone: +91 98765 43210
    </div>
    <div class="meta-box">
      <strong>Invoice Details:</strong><br>
      Invoice No: VLA-2024-${orderNumber}<br>
      Order Reference: #${orderNumber}<br>
      Date: 12 Oct 2024<br>
      Place of Supply: Maharashtra (27)<br>
      Payment Status: PAID (Razorpay Online)
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Item & Description</th>
        <th>HSN Code</th>
        <th class="text-right">Qty</th>
        <th class="text-right">Unit Rate</th>
        <th class="text-right">Taxable Amt</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>1</td>
        <td><strong>Pro-Ject Debut Carbon EVO Turntable</strong><br><span style="font-size: 11px; color: #666;">Walnut Finish</span></td>
        <td>8519</td>
        <td class="text-right">1</td>
        <td class="text-right">₹ 52,542.37</td>
        <td class="text-right">₹ 52,542.37</td>
      </tr>
      <tr>
        <td>2</td>
        <td><strong>KEF Q350 Bookshelf Speakers</strong><br><span style="font-size: 11px; color: #666;">Black</span></td>
        <td>8518</td>
        <td class="text-right">1</td>
        <td class="text-right">₹ 88,983.05</td>
        <td class="text-right">₹ 88,983.05</td>
      </tr>
    </tbody>
  </table>

  <div class="totals">
    <div class="totals-row">
      <span>Subtotal (Excl. Tax)</span>
      <span>₹ 1,41,525.42</span>
    </div>
    <div class="totals-row">
      <span>CGST (9%)</span>
      <span>₹ 12,737.29</span>
    </div>
    <div class="totals-row">
      <span>SGST (9%)</span>
      <span>₹ 12,737.29</span>
    </div>
    <div class="totals-row">
      <span>Insured Shipping</span>
      <span style="color: #16A34A;">FREE</span>
    </div>
    <div class="totals-row final">
      <span>Total Paid</span>
      <span>₹ 1,67,000.00</span>
    </div>
  </div>

  <div class="footer">
    Thank you for choosing VIOLA. All audio gear includes authorized Indian brand warranty.<br>
    This is a computer-generated tax invoice. No signature required.
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html",
    },
  });
}
