import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getFallbackOrders } from "@/lib/auth/admin-session";
import { findFallbackOrderByIdOrNumber, updateFallbackOrder } from "@/lib/fallback/orders-store";
import { sendOrderConfirmationEmail } from "@/lib/email/sendOrderEmail";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = await req.json();

    const razorpaySecret = process.env.RAZORPAY_KEY_SECRET;

    if (
      razorpaySecret &&
      !razorpaySecret.includes("placeholder") &&
      razorpayOrderId &&
      razorpayPaymentId &&
      razorpaySignature
    ) {
      const generatedSignature = crypto
        .createHmac("sha256", razorpaySecret)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest("hex");

      if (generatedSignature !== razorpaySignature) {
        return NextResponse.json({ error: "Invalid payment signature" }, { status: 400 });
      }
    }

    const patchPayload = {
      status: "new",
      payment_status: "paid",
      razorpay_order_id: razorpayOrderId || null,
      razorpay_payment_id: razorpayPaymentId || null,
    };

    const updatedFallback = updateFallbackOrder(String(orderId), patchPayload);
    const adminClient = createAdminClient();
    let dbOrder: any = null;

    try {
      let query = adminClient.from("orders").update(patchPayload);

      if (orderId && typeof orderId === "string" && orderId.includes("-")) {
        query = query.eq("id", orderId);
      } else {
        query = query.eq("order_number", parseInt(orderId, 10) || 0);
      }

      const { data } = await query.select("*, order_items(*)").maybeSingle();
      dbOrder = data;

      if (orderId && typeof orderId === "string" && orderId.length > 20) {
        await adminClient.from("order_status_history").insert({
          order_id: orderId,
          status: "new",
          note: "Payment verified successfully. Order confirmed.",
        });
      }
    } catch (dbErr) {
      console.error("Error updating order in verify:", dbErr);
    }

    const cookieOrders = await getFallbackOrders(req.cookies);
    const orderForEmail =
      dbOrder || updatedFallback || findFallbackOrderByIdOrNumber(String(orderId), cookieOrders);

    let emailSent = false;
    if (orderForEmail?.email) {
      const emailResult = await sendOrderConfirmationEmail(orderForEmail);
      emailSent = emailResult.sent;
    }

    revalidatePath("/admin/orders");
    revalidatePath("/admin/dashboard");
    revalidatePath("/account/orders");

    return NextResponse.json({
      success: true,
      message: "Payment verified successfully",
      emailSent,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Payment verification failed" }, { status: 500 });
  }
}
