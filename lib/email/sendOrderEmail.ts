function formatINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return "₹ 0";
  return `₹ ${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(amount)}`;
}

export interface OrderEmailPayload {
  id: string;
  order_number: number | string;
  email: string;
  phone?: string;
  placed_at?: string;
  subtotal?: number;
  shipping_fee?: number;
  discount?: number;
  tax?: number;
  total: number;
  payment_method?: string;
  payment_status?: string;
  status?: string;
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
    name_snapshot: string;
    sku_snapshot?: string;
    variant_label?: string | null;
    unit_price: number;
    qty: number;
  }>;
}

export interface EmailSendResult {
  sent: boolean;
  provider?: "resend" | "webhook";
  messageId?: string;
  skippedReason?: string;
  error?: string;
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function generateOrderConfirmationEmailHtml(order: OrderEmailPayload): string {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://viola-store.vercel.app").replace(/\/$/, "");
  const addr = order.shipping_address || {};
  const customerName = escapeHtml(addr.name || order.email?.split("@")[0] || "Valued Listener");
  const addressText = [addr.line1, addr.line2, addr.city, addr.state, addr.pincode]
    .filter(Boolean)
    .map(escapeHtml)
    .join(", ");

  const placedDate = order.placed_at
    ? new Date(order.placed_at).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

  const items = Array.isArray(order.order_items) ? order.order_items : [];
  const totalAmount = Number(order.total) || 0;
  const subtotalAmount = Number(order.subtotal ?? totalAmount) || totalAmount;
  const shippingFee = Number(order.shipping_fee ?? 0);
  const gstIncluded = Number(order.tax ?? Math.round((totalAmount * 18) / 118));
  const paymentMethodLabel = escapeHtml((order.payment_method || "Online").toUpperCase());
  const paymentStatusLabel = escapeHtml((order.payment_status || "PAID").toUpperCase());

  const itemsRows = items
    .map((item) => {
      const qty = Number(item.qty) || 1;
      const unitPrice = Number(item.unit_price) || 0;
      const lineTotal = qty * unitPrice;
      const variant = item.variant_label ? ` (${escapeHtml(item.variant_label)})` : "";
      const sku = item.sku_snapshot ? `<div style="font-size:11px;color:#6B7280;">SKU: ${escapeHtml(item.sku_snapshot)}</div>` : "";
      return `
        <tr>
          <td style="padding:12px 10px;border-bottom:1px solid #E5E7EB;font-size:13px;color:#111111;">
            <strong>${escapeHtml(item.name_snapshot)}${variant}</strong>
            ${sku}
          </td>
          <td align="center" style="padding:12px 10px;border-bottom:1px solid #E5E7EB;font-size:13px;color:#374151;">${qty}</td>
          <td align="right" style="padding:12px 10px;border-bottom:1px solid #E5E7EB;font-size:13px;color:#111111;font-weight:600;">${escapeHtml(formatINR(lineTotal))}</td>
        </tr>
      `;
    })
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Order Confirmation #${escapeHtml(order.order_number)} | VIOLA</title>
</head>
<body style="margin:0;padding:0;background-color:#F7F5F0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#111111;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="padding:28px 12px;background-color:#F7F5F0;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:620px;background-color:#FFFFFF;border:1px solid #EBE5DB;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:28px 28px 20px;border-bottom:1px solid #EBE5DB;background-color:#111111;color:#FFFFFF;">
              <div style="font-size:24px;letter-spacing:0.25em;color:#C9A227;font-family:Georgia,serif;">VIOLA</div>
              <div style="font-size:11px;color:#D1D5DB;letter-spacing:0.08em;text-transform:uppercase;margin-top:4px;">Premium Audio &amp; Acoustic Retail</div>
            </td>
          </tr>

          <tr>
            <td style="padding:28px;">
              <div style="display:inline-block;padding:4px 12px;border-radius:999px;background-color:#DCFCE7;color:#15803D;font-size:11px;font-weight:600;margin-bottom:12px;">
                Order Confirmed
              </div>
              <h1 style="margin:0 0 8px;font-size:22px;font-weight:600;color:#111111;">
                Thank you for your order, ${customerName}!
              </h1>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#4B5563;">
                We have received your order <strong>#${escapeHtml(order.order_number)}</strong> placed on ${escapeHtml(placedDate)}. Our acoustic team is preparing your items for dispatch.
              </p>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FAF8F4;border:1px solid #EBE5DB;border-radius:12px;margin-bottom:22px;">
                <tr>
                  <td style="padding:14px 16px;font-size:12.5px;line-height:1.6;color:#374151;">
                    <strong style="color:#111111;">Order Summary</strong><br />
                    Order Number: <strong>#${escapeHtml(order.order_number)}</strong><br />
                    Payment: ${paymentMethodLabel} (${paymentStatusLabel})<br />
                    Shipping To: ${addressText || "Studio Delivery"}<br />
                    Phone: ${escapeHtml(addr.phone || order.phone || "—")}
                  </td>
                </tr>
              </table>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin-bottom:18px;">
                <thead>
                  <tr>
                    <th align="left" style="padding:10px;background-color:#111111;color:#FFFFFF;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;">Item</th>
                    <th align="center" style="padding:10px;background-color:#111111;color:#FFFFFF;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;">Qty</th>
                    <th align="right" style="padding:10px;background-color:#111111;color:#FFFFFF;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  ${itemsRows}
                </tbody>
              </table>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size:13px;color:#374151;margin-bottom:24px;">
                <tr>
                  <td style="padding:4px 0;">Subtotal</td>
                  <td align="right" style="padding:4px 0;">${escapeHtml(formatINR(subtotalAmount))}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;">Included GST (18%)</td>
                  <td align="right" style="padding:4px 0;">${escapeHtml(formatINR(gstIncluded))}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;">Shipping &amp; Insurance</td>
                  <td align="right" style="padding:4px 0;color:#15803D;font-weight:600;">${shippingFee > 0 ? escapeHtml(formatINR(shippingFee)) : "FREE"}</td>
                </tr>
                <tr>
                  <td style="padding:10px 0 0;border-top:1.5px solid #111111;font-size:15px;font-weight:700;color:#111111;">Total Paid</td>
                  <td align="right" style="padding:10px 0 0;border-top:1.5px solid #111111;font-size:15px;font-weight:700;color:#111111;">${escapeHtml(formatINR(totalAmount))}</td>
                </tr>
              </table>

              <div style="text-align:center;margin-bottom:22px;">
                <a href="${siteUrl}/order-confirmation/${encodeURIComponent(String(order.order_number))}" style="display:inline-block;padding:12px 26px;background-color:#111111;color:#FFFFFF;text-decoration:none;border-radius:999px;font-size:13px;font-weight:600;">
                  View Order &amp; Tax Invoice
                </a>
              </div>

              <div style="border-top:1px solid #EBE5DB;padding-top:16px;font-size:12px;color:#6B7280;line-height:1.6;">
                Need help with your order? Reply to <a href="mailto:redefineaudio@gmail.com" style="color:#111111;">redefineaudio@gmail.com</a> or call/WhatsApp <strong>+91 84240 34536</strong> (Mon–Sat 11:00–20:40, Sun 11:00–18:00).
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

export async function sendOrderConfirmationEmail(order: OrderEmailPayload): Promise<EmailSendResult> {
  const recipient = order.email?.trim();
  if (!recipient || !recipient.includes("@")) {
    return { sent: false, skippedReason: "missing_recipient_email" };
  }

  const subject = `Order Confirmed #${order.order_number} | VIOLA Audio`;
  const html = generateOrderConfirmationEmailHtml(order);

  const resendApiKey = (process.env.RESEND_API_KEY || "").trim();
  const isResendConfigured =
    Boolean(resendApiKey) &&
    resendApiKey !== "re_123456789" &&
    !resendApiKey.includes("placeholder") &&
    !resendApiKey.includes("your_");

  if (isResendConfigured) {
    const fromEmail = (process.env.EMAIL_FROM || "VIOLA Audio <onboarding@resend.dev>").trim();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${resendApiKey}`,
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [recipient],
          subject,
          html,
        }),
        signal: controller.signal,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const errMsg = data?.message || data?.error || `HTTP ${res.status}`;
        console.error("[EMAIL] Resend failed:", errMsg);
        return { sent: false, provider: "resend", error: errMsg };
      }

      return { sent: true, provider: "resend", messageId: data?.id };
    } catch (err: any) {
      console.error("[EMAIL] Resend request error:", err?.message || err);
      return { sent: false, provider: "resend", error: err?.message || "Email request failed" };
    } finally {
      clearTimeout(timer);
    }
  }

  const webhookUrl = (process.env.EMAIL_WEBHOOK_URL || "").trim();
  if (webhookUrl) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: recipient, subject, html, order }),
        signal: controller.signal,
      });
      if (res.ok) {
        return { sent: true, provider: "webhook" };
      }
      return { sent: false, provider: "webhook", error: `HTTP ${res.status}` };
    } catch (err: any) {
      return { sent: false, provider: "webhook", error: err?.message || "Webhook failed" };
    } finally {
      clearTimeout(timer);
    }
  }

  console.warn(
    `[EMAIL] Confirmation email for Order #${order.order_number} -> ${recipient} skipped: RESEND_API_KEY is not configured.`
  );
  return { sent: false, skippedReason: "email_provider_not_configured" };
}
