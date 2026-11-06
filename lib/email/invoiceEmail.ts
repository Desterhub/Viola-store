import { WATERMARK_CONFIG } from "@/lib/constants/watermark";
import { VIOLA_LOGO_PNG_BASE64 } from "@/lib/constants/watermarkData";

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
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Recent";

  const items = order.order_items || [];
  const rotationTransform = WATERMARK_CONFIG.enableRotation
    ? `transform: rotate(${WATERMARK_CONFIG.rotationDeg}deg); -webkit-transform: rotate(${WATERMARK_CONFIG.rotationDeg}deg); -ms-transform: rotate(${WATERMARK_CONFIG.rotationDeg}deg);`
    : "";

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
    .email-wrapper { width: 100%; table-layout: fixed; background-color: #f4f4f5; padding: 30px 10px; }
    .email-container { max-width: 680px; width: 100%; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e5e7eb; position: relative; }
    .items-table th { background-color: #111111; color: #ffffff; padding: 10px 12px; font-size: 12px; font-weight: 500; text-align: left; }
    .items-table td { padding: 12px; border-bottom: 1px solid #e5e7eb; font-size: 13px; }
    .text-right { text-align: right; }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;">
  <table role="presentation" class="email-wrapper" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f4f4f5; padding: 30px 10px;">
    <tr>
      <td align="center">
        <!-- Main Card Container with Relative Positioning -->
        <table role="presentation" class="email-container" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 680px; width: 100%; margin: 0 auto; background-color: #ffffff; border-radius: 16px; border: 1px solid #e5e7eb; position: relative;">
          <tr>
            <td style="padding: 36px 32px; position: relative;">

              <!-- WATERMARK LAYER (Centered Behind Content) -->
              <!-- Using PNG with transparent background and fallback positioning -->
              <div style="position: absolute; top: 50%; left: 50%; width: 320px; max-width: 80%; transform: translate(-50%, -50%) ${rotationTransform}; -webkit-transform: translate(-50%, -50%) ${rotationTransform}; -ms-transform: translate(-50%, -50%) ${rotationTransform}; opacity: ${WATERMARK_CONFIG.opacity}; pointer-events: none; z-index: 0; text-align: center; margin-top: -120px; margin-left: -160px;">
                <img src="${imageSrc}" alt="" width="320" style="width: 100%; max-width: 320px; height: auto; display: block; border: 0; opacity: ${WATERMARK_CONFIG.opacity}; filter: alpha(opacity=${Math.round(WATERMARK_CONFIG.opacity * 100)});" />
              </div>

              <!-- CONTENT LAYER (Above Watermark, text selectable and clickable) -->
              <div style="position: relative; z-index: 1;">
                <!-- Header -->
                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-bottom: 2px solid #111111; padding-bottom: 20px; margin-bottom: 24px;">
                  <tr>
                    <td valign="top" style="text-align: left;">
                      <div style="font-size: 26px; font-weight: 600; letter-spacing: 0.15em; color: #C9A227; font-family: serif;">VIOLA</div>
                      <div style="font-size: 11px; color: #666666; margin-top: 4px;">Premium Audio & Acoustic Retail</div>
                    </td>
                    <td valign="top" style="text-align: right; font-size: 11px; color: #555555; line-height: 1.5;">
                      <strong style="color: #111111;">VIOLA AUDIO PVT LTD</strong><br />
                      Acoustic Studio, Bandra West<br />
                      Mumbai, Maharashtra 400050<br />
                      GSTIN: 27AABCU9603R1ZM<br />
                      support@violaaudio.in
                    </td>
                  </tr>
                </table>

                <!-- Title -->
                <div style="text-align: center; font-size: 16px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 24px; color: #111111;">
                  Original Tax Invoice
                </div>

                <!-- Meta Details -->
                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 28px;">
                  <tr>
                    <td width="48%" valign="top" style="background-color: #f9f9f9; padding: 14px 16px; border-radius: 8px; border: 1px solid #eeeeee; font-size: 12px; line-height: 1.6;">
                      <strong style="color: #111111;">Billed & Shipped To:</strong><br />
                      ${customerName}<br />
                      ${addressLine || "Digital Delivery / Studio Pickup"}<br />
                      Phone: ${customerPhone}<br />
                      Email: ${order.email || "N/A"}
                    </td>
                    <td width="4%"></td>
                    <td width="48%" valign="top" style="background-color: #f9f9f9; padding: 14px 16px; border-radius: 8px; border: 1px solid #eeeeee; font-size: 12px; line-height: 1.6;">
                      <strong style="color: #111111;">Invoice Details:</strong><br />
                      Invoice No: VLA-${order.order_number}<br />
                      Order Reference: #${order.order_number}<br />
                      Date: ${placedDate}<br />
                      Payment: ${order.payment_method || "Online"} (${order.payment_status?.toUpperCase() || "PAID"})
                    </td>
                  </tr>
                </table>

                <!-- Line Items Table -->
                <table width="100%" cellpadding="0" cellspacing="0" border="0" class="items-table" style="margin-bottom: 24px; width: 100%; border-collapse: collapse;">
                  <thead>
                    <tr>
                      <th style="background-color: #111111; color: #ffffff; padding: 10px 12px; font-size: 11px; font-weight: 500; text-align: left;">#</th>
                      <th style="background-color: #111111; color: #ffffff; padding: 10px 12px; font-size: 11px; font-weight: 500; text-align: left;">Description</th>
                      <th style="background-color: #111111; color: #ffffff; padding: 10px 12px; font-size: 11px; font-weight: 500; text-align: left;">SKU</th>
                      <th style="background-color: #111111; color: #ffffff; padding: 10px 12px; font-size: 11px; font-weight: 500; text-align: right;">Qty</th>
                      <th style="background-color: #111111; color: #ffffff; padding: 10px 12px; font-size: 11px; font-weight: 500; text-align: right;">Unit Price</th>
                      <th style="background-color: #111111; color: #ffffff; padding: 10px 12px; font-size: 11px; font-weight: 500; text-align: right;">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${items
                      .map(
                        (item: any, idx: number) => `
                    <tr>
                      <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb; font-size: 12px; color: #555555;">${idx + 1}</td>
                      <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb; font-size: 12px; font-weight: 600; color: #111111;">${item.name_snapshot}</td>
                      <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb; font-size: 12px; color: #666666;">${item.sku_snapshot || "VLA-SKU"}</td>
                      <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb; font-size: 12px; text-align: right; color: #111111;">${item.qty}</td>
                      <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb; font-size: 12px; text-align: right; color: #111111;">₹ ${Number(item.unit_price).toLocaleString("en-IN")}</td>
                      <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb; font-size: 12px; text-align: right; font-weight: 600; color: #111111;">₹ ${(item.qty * Number(item.unit_price)).toLocaleString("en-IN")}</td>
                    </tr>
                    `
                      )
                      .join("")}
                  </tbody>
                </table>

                <!-- Totals -->
                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 30px;">
                  <tr>
                    <td width="55%"></td>
                    <td width="45%">
                      <table width="100%" cellpadding="4" cellspacing="0" border="0" style="font-size: 12px;">
                        <tr>
                          <td style="color: #666666;">Subtotal</td>
                          <td align="right" style="color: #111111;">₹ ${Number(order.subtotal || order.total).toLocaleString("en-IN")}</td>
                        </tr>
                        <tr>
                          <td style="color: #666666;">Shipping Fee</td>
                          <td align="right" style="color: #111111;">${order.shipping_fee > 0 ? "₹ " + Number(order.shipping_fee).toLocaleString("en-IN") : "FREE"}</td>
                        </tr>
                        <tr>
                          <td style="color: #666666;">GST Included (18%)</td>
                          <td align="right" style="color: #111111;">₹ ${Math.round((Number(order.total) * 18) / 118).toLocaleString("en-IN")}</td>
                        </tr>
                        <tr>
                          <td style="font-weight: bold; font-size: 14px; border-top: 1px solid #111111; padding-top: 8px; color: #111111;">Total Paid</td>
                          <td align="right" style="font-weight: bold; font-size: 14px; border-top: 1px solid #111111; padding-top: 8px; color: #111111;">₹ ${Number(order.total).toLocaleString("en-IN")}</td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>

                <!-- Footer -->
                <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; text-align: center; font-size: 11px; color: #888888; line-height: 1.5;">
                  <p style="margin: 0 0 4px;">This is a computer-generated tax invoice. Authorized signatory not required.</p>
                  <p style="margin: 0;">VIOLA Audio • Registered Under Central Goods and Services Tax Act 2017</p>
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

