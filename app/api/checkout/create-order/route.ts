import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { items, contact, shippingAddress, paymentMethod } = body;

    if (!items || items.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    }

    if (!contact?.email || !shippingAddress?.pincode) {
      return NextResponse.json({ error: "Missing required contact or shipping details" }, { status: 400 });
    }

    const subtotal = items.reduce((sum: number, item: any) => sum + item.price * item.qty, 0);
    const shippingFee = 0;
    const total = subtotal + shippingFee;

    const supabase = await createClient();

    // Generate random 5 digit order number like #10482
    const orderNumber = Math.floor(10000 + Math.random() * 90000);

    let dbOrderId = `ord-${Date.now()}`;

    try {
      const { data: orderData, error } = await supabase
        .from("orders")
        .insert({
          email: contact.email,
          phone: contact.phone || shippingAddress.phone,
          status: paymentMethod === "cod" ? "new" : "pending_payment",
          subtotal,
          shipping_fee: shippingFee,
          discount: 0,
          total,
          payment_method: paymentMethod || "razorpay",
          payment_status: paymentMethod === "cod" ? "pending" : "pending",
          shipping_address: shippingAddress,
          order_number: orderNumber,
        })
        .select("id")
        .single();

      if (orderData?.id) {
        dbOrderId = orderData.id;

        // Insert order items
        const orderItems = items.map((item: any) => ({
          order_id: dbOrderId,
          product_id: item.productId?.startsWith("prod-") ? null : item.productId,
          name_snapshot: item.name,
          unit_price: item.price,
          qty: item.qty,
          image_snapshot: item.image,
        }));

        await supabase.from("order_items").insert(orderItems);
      }
    } catch {
      // Fallback for demo mode
    }

    // Check if Razorpay keys exist
    const razorpayKeyId = process.env.RAZORPAY_KEY_ID;
    const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;

    let razorpayOrderId = null;

    if (razorpayKeyId && razorpayKeySecret && paymentMethod !== "cod") {
      try {
        const auth = Buffer.from(`${razorpayKeyId}:${razorpayKeySecret}`).toString("base64");
        const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Basic ${auth}`,
          },
          body: JSON.stringify({
            amount: total * 100, // in paise
            currency: "INR",
            receipt: `rcpt_${orderNumber}`,
          }),
        });

        if (rzpRes.ok) {
          const rzpData = await rzpRes.json();
          razorpayOrderId = rzpData.id;
        }
      } catch {
        // Fall back to direct test flow
      }
    }

    return NextResponse.json({
      success: true,
      orderId: dbOrderId,
      orderNumber,
      total,
      razorpayOrderId,
      razorpayKeyId: razorpayKeyId || "rzp_test_placeholder",
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to create order" }, { status: 500 });
  }
}
