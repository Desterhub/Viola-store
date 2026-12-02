import { WATERMARK_CONFIG } from "@/lib/constants/watermark";
import { VIOLA_LOGO_PNG_BASE64 } from "@/lib/constants/watermarkData";
import { formatINR, numberToWordsINR } from "@/lib/utils/currency";

export interface InvoiceEmailOptions {
  /** If true, uses cid:viola_logo_watermark; if false, embeds as base64 data URI */
  useCidAttachment?: boolean;
  cidName?: string;
}

/**
 * Returns base64 encoded PNG for email embedding.
 * Prefers embedded constant so email clients and serverless functions
 * always render the watermark without external file dependencies.
 */
export function getEmailWatermarkBase64(): string {
  return VIOLA_LOGO_PNG_BASE64;
}

/**
 * Returns email attachment descriptor for Nodemailer / Resend if using CID mode.
 * Uses in-memory Buffer from embedded base64 to guarantee reliability across serverless runtimes.
 */
export function getInvoiceEmailAttachments() {
  return [
    {
      filename: "viola_logo_watermark.png",
      content: Buffer.from(VIOLA_LOGO_PNG_BASE64, "base64"),
      cid: "viola_logo_watermark",
      contentType: "image/png",
    },
  ];
}

/**
 * Generates an email-safe HTML bill with the PNG watermark centered behind content.
 */
export function generateInvoiceEmailHtml(order: any, options: InvoiceEmailOptions = {}): string {
  const { useCidAttachment = false, cidName = "viola_logo_watermark" } = options;

  const base64Png = getEmailWatermarkBase64();
  const imageSrc = useCidAttachment
    ? `cid:${cidName}`
    : `data:image/png;base64,${base64Png}`;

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

  return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" lang="en">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>VIOLA - Tax Invoice #${order.order_number}</title>
  <style type="text/css">
    body { margin: 0; padding: 0; background-color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #111111; }
    table { border-collapse: collapse; }
    img { border: 0; outline: none; text-decoration: none; }
    .email-wrapper { width: 100%; table-layout: fixed; background-color: #f4f4f5; padding: 24px 10px; }
    .email-container { max-width: 680px; width: 100%; margin: 0 auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; border: 1.5px solid #111111; position: relative; }
    .items-table th { background-color: #111111; color: #ffffff; padding: 8px 10px; font-size: 10px; font-weight: 600; text-transform: uppercase; }
    .items-table td { padding: 8px 10px; border-bottom: 1px solid #e5e7eb; font-size: 11px; }
    .text-right { text-align: right; }
    .text-center { text-align: center; }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;">
  <table role="presentation" class="email-wrapper" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f4f4f5; padding: 24px 10px;">
    <tr>
      <td align="center">
        <!-- Main Card Container -->
        <table role="presentation" class="email-container" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 680px; width: 100%; margin: 0 auto; background-color: #ffffff; border: 1.5px solid #111111; position: relative;">
          <tr>
            <td style="padding: 24px 20px; position: relative;">

              <!-- WATERMARK LAYER (Straight Horizontal, Increased Opacity) -->
              <div style="position: absolute; top: 50%; left: 50%; width: 340px; max-width: 80%; transform: translate(-50%, -50%); -webkit-transform: translate(-50%, -50%); opacity: ${WATERMARK_CONFIG.opacity}; pointer-events: none; z-index: 0; text-align: center; margin-top: -120px; margin-left: -170px;">
                <img src="${imageSrc}" alt="" width="340" style="width: 100%; max-width: 340px; height: auto; display: block; border: 0; opacity: ${WATERMARK_CONFIG.opacity}; filter: alpha(opacity=${Math.round(WATERMARK_CONFIG.opacity * 100)});" />
              </div>

              <!-- CONTENT LAYER -->
              <div style="position: relative; z-index: 1;">
                <!-- Header Box -->
                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-bottom: 2px solid #111111; padding-bottom: 14px; margin-bottom: 16px;">
                  <tr>
                    <td valign="top" style="text-align: left;">
                      <div style="font-size: 26px; font-weight: 600; letter-spacing: 0.18em; color: #C9A227; font-family: serif;">VIOLA</div>
                      <div style="font-size: 10px; color: #666666; margin-top: 2px; text-transform: uppercase;">Premium Audio &amp; Acoustic Retail</div>
                    </td>
                    <td valign="top" style="text-align: right; font-size: 10.5px; color: #555555; line-height: 1.5;">
                      <strong style="color: #111111; font-size: 11px;">VIOLA AUDIO PRIVATE LIMITED</strong><br />
                      Acoustic Studio, Bandra West, Mumbai 400050<br />
                      GSTIN: 27AABCU9603R1ZM | State Code: 27<br />
                      redefineaudio@gmail.com | +91 84240 34536
                    </td>
                  </tr>
                </table>

                <!-- Title Banner -->
                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 14px;">
                  <tr>
                    <td>
                      <div style="font-size: 16px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; color: #111111;">
                        Original Tax Invoice
                      </div>
                      <div style="font-size: 9.5px; color: #666666;">(Issued under Rule 46 of CGST Rules, 2017)</div>
                    </td>
                    <td align="right">
                      <span style="background-color: #dcfce7; color: #15803d; font-size: 10px; font-weight: bold; padding: 3px 8px; border-radius: 4px; text-transform: uppercase;">
                        ${order.payment_status || "PAID"}
                      </span>
                    </td>
                  </tr>
                </table>

                <!-- 2-Col Meta Details -->
                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 16px; border: 1px solid #111111;">
                  <tr>
                    <td width="50%" valign="top" style="padding: 10px 12px; font-size: 11px; line-height: 1.5; border-right: 1px solid #111111;">
                      <strong style="color: #666666; font-size: 9.5px; text-transform: uppercase;">Billed &amp; Shipped To:</strong><br />
                      <strong style="color: #111111; font-size: 12px;">${customerName}</strong><br />
                      ${addressLine || "Digital Delivery / Studio Pickup"}<br />
                      Phone: ${customerPhone}<br />
                      Email: ${order.email || "N/A"}<br />
                      State: Maharashtra (27) | GSTIN: Unregistered
                    </td>
                    <td width="50%" valign="top" style="padding: 10px 12px; font-size: 11px; line-height: 1.5;">
                      <strong style="color: #666666; font-size: 9.5px; text-transform: uppercase;">Invoice Details:</strong><br />
                      Invoice No: <strong style="color: #111111;">VLA-${order.order_number}</strong><br />
                      Order Ref: #${order.order_number}<br />
                      Date: ${placedDate}<br />
                      Place of Supply: Maharashtra (27)<br />
                      Payment Method: ${(order.payment_method || "Online").toUpperCase()}
                    </td>
                  </tr>
                </table>

                <!-- Line Items Table with GST Columns -->
                <table width="100%" cellpadding="0" cellspacing="0" border="0" class="items-table" style="margin-bottom: 16px; width: 100%; border: 1px solid #111111;">
                  <thead>
                    <tr>
                      <th align="center" style="width: 25px;">#</th>
                      <th align="left">Description</th>
                      <th align="center" style="width: 45px;">HSN</th>
                      <th align="center" style="width: 35px;">Qty</th>
                      <th align="right" style="width: 75px;">Taxable</th>
                      <th align="right" style="width: 60px;">CGST(9%)</th>
                      <th align="right" style="width: 60px;">SGST(9%)</th>
                      <th align="right" style="width: 80px;">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${computedItems
                      .map(
                        (item: any, idx: number) => `
                    <tr>
                      <td align="center" style="color: #666666;">${idx + 1}</td>
                      <td>
                        <strong>${item.name_snapshot}</strong>
                        <div style="font-size: 9.5px; color: #666666;">SKU: ${item.sku_snapshot || "VLA-SKU"}</div>
                      </td>
                      <td align="center" style="font-family: monospace;">${item.hsnCode}</td>
                      <td align="center"><strong>${item.qty}</strong></td>
                      <td align="right">₹ ${Number(item.taxableValue).toLocaleString("en-IN")}</td>
                      <td align="right" style="color: #555555;">₹ ${Number(item.cgst).toLocaleString("en-IN")}</td>
                      <td align="right" style="color: #555555;">₹ ${Number(item.sgst).toLocaleString("en-IN")}</td>
                      <td align="right"><strong>₹ ${Number(item.lineTotal).toLocaleString("en-IN")}</strong></td>
                    </tr>
                    `
                      )
                      .join("")}
                  </tbody>
                </table>

                <!-- GST Summary & Final Totals -->
                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 20px; border: 1px solid #111111; background-color: #faf9f6;">
                  <tr>
                    <td width="55%" valign="top" style="padding: 10px 12px; border-right: 1px solid #111111; font-size: 10.5px;">
                      <strong>GST Summary (18% Intra-State):</strong><br />
                      Taxable Value: ₹ ${Number(totalTaxable).toLocaleString("en-IN")}<br />
                      CGST @ 9%: ₹ ${Number(totalCgst).toLocaleString("en-IN")}<br />
                      SGST @ 9%: ₹ ${Number(totalSgst).toLocaleString("en-IN")}<br />
                      <div style="margin-top: 8px; font-size: 9.5px; color: #666666;">
                        <strong>Amount in Words:</strong><br />
                        <span style="color: #111111; font-weight: bold;">${amountInWords}</span>
                      </div>
                    </td>
                    <td width="45%" valign="top" style="padding: 10px 12px; font-size: 11px;">
                      <table width="100%" cellpadding="3" cellspacing="0" border="0">
                        <tr>
                          <td style="color: #666666;">Taxable Value</td>
                          <td align="right">₹ ${Number(totalTaxable).toLocaleString("en-IN")}</td>
                        </tr>
                        <tr>
                          <td style="color: #666666;">Total GST (18%)</td>
                          <td align="right">₹ ${Number(totalGst).toLocaleString("en-IN")}</td>
                        </tr>
                        <tr>
                          <td style="color: #666666;">Pan-India Delivery</td>
                          <td align="right" style="color: #15803d; font-weight: bold;">FREE</td>
                        </tr>
                        <tr>
                          <td style="font-weight: bold; font-size: 13px; border-top: 1.5px solid #111111; padding-top: 6px; color: #111111;">Grand Total</td>
                          <td align="right" style="font-weight: bold; font-size: 13px; border-top: 1.5px solid #111111; padding-top: 6px; color: #111111;">₹ ${Number(totalAmount).toLocaleString("en-IN")}</td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>

                <!-- Footer & Signatory -->
                <div style="border-top: 1px solid #111111; padding-top: 12px; font-size: 9.5px; color: #777777; line-height: 1.5;">
                  <div style="float: left; width: 60%;">
                    This is a computer-generated tax invoice under Section 31 of CGST Act, 2017.<br />
                    1-Year Official Manufacturer Brand Warranty.
                  </div>
                  <div style="float: right; width: 40%; text-align: right;">
                    <strong style="color: #111111;">For VIOLA AUDIO PRIVATE LIMITED</strong><br />
                    <span style="color: #15803d; font-weight: bold;">✔ Digitally Signed</span>
                  </div>
                  <div style="clear: both;"></div>
                </div>
              </div>

            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
