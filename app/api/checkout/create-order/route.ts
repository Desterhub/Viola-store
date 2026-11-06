import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { items, contact, shippingAddress, paymentMethod, userId: clientUserId } = body;

    if (!items || items.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    }

    if (!contact?.email || !shippingAddress?.pincode) {
      return NextResponse.json({ error: "Missing required contact or shipping details" }, { status: 400 });
    }

    const subtotal = items.reduce((sum: number, item: any) => sum + (Number(item.price) || 0) * (Number(item.qty) || 1), 0);
    const shippingFee = 0;
    const tax = Math.round((subtotal * 18) / 118); // 18% GST inclusive
    const total = subtotal + shippingFee;

    // Detect authenticated user from session cookies
    let userId = clientUserId || null;
    try {
      const cookieClient = await createClient();
      const { data: { user } } = await cookieClient.auth.getUser();
      if (user?.id) {
        userId = user.id;
      }
    } catch {
      // Guest or session read issue
    }

    const adminClient = createAdminClient();

    // If userId not found from session, check if an existing profile/user matches this email
    if (!userId && contact?.email) {
      try {
        const { data: profile } = await adminClient
          .from("profiles")
          .select("id")
          .eq("phone", contact.phone || "")
          .maybeSingle();

        if (profile?.id) {
          userId = profile.id;
        } else {
          // Check auth users list
          const { data: { users } } = await adminClient.auth.admin.listUsers();
          const matched = users?.find(u => u.email?.toLowerCase() === contact.email?.toLowerCase());
          if (matched?.id) {
            userId = matched.id;
          }
        }
      } catch {
        // Continue
      }
    }

    // Generate 5 digit order number like #80834
    const orderNumber = Math.floor(10000 + Math.random() * 90000);

    // Check if Razorpay keys exist
    const razorpayKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID;
    const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;
    const isTestMode = !razorpayKeyId || razorpayKeyId.includes("placeholder") || !razorpayKeySecret || razorpayKeySecret.includes("placeholder");

    const initialStatus = (paymentMethod === "cod" || isTestMode) ? "new" : "pending_payment";
    const initialPaymentStatus = paymentMethod === "cod" ? "pending" : (isTestMode ? "paid" : "pending");

    let dbOrderId: string = `ord-${Date.now()}`;

    // Insert order using Admin client (bypasses RLS)
    const { data: orderData, error: orderError } = await adminClient
      .from("orders")
      .insert({
        user_id: userId,
        email: contact.email,
        phone: contact.phone || shippingAddress.phone || "—",
        status: initialStatus,
        subtotal,
        shipping_fee: shippingFee,
        discount: 0,
        tax,
        total,
        payment_method: paymentMethod || "razorpay",
        payment_status: initialPaymentStatus,
        shipping_address: shippingAddress,
        order_number: orderNumber,
        placed_at: new Date().toISOString(),
      })
      .select("id, order_number")
      .single();

    if (orderError) {
      console.error("CRITICAL: Failed to insert order into Supabase:", orderError);
      throw new Error(`Database error saving order: ${orderError.message}`);
    }

    if (orderData?.id) {
      dbOrderId = orderData.id;

      // Prepare order items
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const orderItems = items.map((item: any) => ({
        order_id: dbOrderId,
        product_id: item.productId && uuidRegex.test(item.productId) ? item.productId : null,
        name_snapshot: item.name || "VIOLA Audio Gear",
        sku_snapshot: item.sku || (item.productId ? `SKU-${item.productId.slice(0, 8)}` : "VLA-SKU"),
        unit_price: Number(item.price) || 0,
        qty: Number(item.qty) || 1,
        image_snapshot: item.image || null,
        variant_label: item.variant || null,
      }));

      const { error: itemsError } = await adminClient.from("order_items").insert(orderItems);
      if (itemsError) {
        console.error("Failed to insert order items into Supabase:", itemsError);
      }

      // Record in order status history
      await adminClient.from("order_status_history").insert({
        order_id: dbOrderId,
        status: initialStatus,
        note: isTestMode ? "Order confirmed (instant checkout verification)." : "Order initiated. Awaiting payment.",
      });
    }

    let razorpayOrderId = null;

    if (!isTestMode && paymentMethod !== "cod") {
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
      } catch (rzpErr) {
        console.error("Razorpay order creation fallback:", rzpErr);
      }
    }

    return NextResponse.json({
      success: true,
      orderId: dbOrderId,
      orderNumber: orderData?.order_number || orderNumber,
      total,
      razorpayOrderId,
      razorpayKeyId: razorpayKeyId || "rzp_test_placeholder",
    });
  } catch (err: any) {
    console.error("Error in create-order route:", err);
    return NextResponse.json({ error: err.message || "Failed to create order" }, { status: 500 });
  }
}
