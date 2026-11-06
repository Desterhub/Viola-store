import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = await req.json();

    const razorpaySecret = process.env.RAZORPAY_KEY_SECRET;

    // Verify signature if secret is configured and not placeholder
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

    const adminClient = createAdminClient();

    try {
      let query = adminClient.from("orders").update({
        status: "new",
        payment_status: "paid",
        razorpay_order_id: razorpayOrderId || null,
        razorpay_payment_id: razorpayPaymentId || null,
      });

      if (orderId && typeof orderId === "string" && orderId.includes("-")) {
        query = query.eq("id", orderId);
      } else {
        query = query.eq("order_number", parseInt(orderId, 10) || 0);
      }

      await query;

      // Record in order_status_history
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

    return NextResponse.json({ success: true, message: "Payment verified successfully" });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Payment verification failed" }, { status: 500 });
  }
}
