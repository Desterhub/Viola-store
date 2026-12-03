import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseCircuitOpen, withTimeout } from "@/lib/supabase/fetch";
import {
  ADMIN_SESSION_TTL_SECONDS,
  FALLBACK_ORDERS_COOKIE,
  getAnyFallbackSession,
  getFallbackOrders,
  isSupabaseReachabilityError,
  signDataToken,
} from "@/lib/auth/admin-session";
import { saveFallbackOrder, type FallbackOrderRecord } from "@/lib/fallback/orders-store";
import { upsertFallbackCustomer } from "@/lib/fallback/customers-store";
import { sendOrderConfirmationEmail } from "@/lib/email/sendOrderEmail";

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

    const subtotal = items.reduce(
      (sum: number, item: any) => sum + (Number(item.price) || 0) * (Number(item.qty) || 1),
      0
    );
    const shippingFee = 0;
    const tax = Math.round((subtotal * 18) / 118); // 18% GST inclusive
    const total = subtotal + shippingFee;

    let userId = clientUserId || null;
    try {
      const cookieClient = await createClient();
      const {
        data: { user },
      } = await cookieClient.auth.getUser();
      if (user?.id) {
        userId = user.id;
      }
    } catch {
      // Check signed fallback session below
    }

    if (!userId) {
      const fallbackSession = await getAnyFallbackSession(req.cookies);
      if (fallbackSession?.sub) {
        userId = fallbackSession.sub;
      }
    }

    const orderNumber = Math.floor(10000 + Math.random() * 90000);
    const razorpayKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID;
    const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;
    const isTestMode =
      !razorpayKeyId ||
      razorpayKeyId.includes("placeholder") ||
      !razorpayKeySecret ||
      razorpayKeySecret.includes("placeholder");

    const isDirectOfflineOrder = paymentMethod === "cod" || paymentMethod === "whatsapp";
    const initialStatus = isDirectOfflineOrder || isTestMode ? "new" : "pending_payment";
    const initialPaymentStatus = isDirectOfflineOrder
      ? "pending"
      : isTestMode
      ? "paid"
      : "pending";
    const placedAt = new Date().toISOString();

    const mappedOrderItems = items.map((item: any, idx: number) => ({
      id: `item-${Date.now()}-${idx}`,
      name_snapshot: item.name || "VIOLA Audio Gear",
      sku_snapshot: item.sku || (item.productId ? `SKU-${String(item.productId).slice(0, 8)}` : "VLA-SKU"),
      unit_price: Number(item.price) || 0,
      qty: Number(item.qty) || 1,
      image_snapshot: item.image || "",
      variant_label: item.variant || null,
    }));

    const persistToSharedFallbackStore = async (orderIdToUse?: string): Promise<NextResponse> => {
      const fallbackOrderId = orderIdToUse || `ord-${Date.now()}`;
      const newOrder: FallbackOrderRecord = {
        id: fallbackOrderId,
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
        placed_at: placedAt,
        order_items: mappedOrderItems,
      };

      // Save to process/disk shared store so Admin Portal sees order & customer immediately
      saveFallbackOrder(newOrder);
      upsertFallbackCustomer({
        id: userId,
        email: contact.email,
        fullName: shippingAddress.name,
        phone: contact.phone || shippingAddress.phone,
        joinedAt: placedAt,
      });

      // Also sync compact order snapshot in browser cookie across serverless restarts (<3KB)
      const compactCookieOrder = {
        id: newOrder.id,
        user_id: newOrder.user_id,
        email: newOrder.email,
        phone: newOrder.phone,
        status: newOrder.status,
        subtotal: newOrder.subtotal,
        total: newOrder.total,
        payment_method: newOrder.payment_method,
        payment_status: newOrder.payment_status,
        shipping_address: newOrder.shipping_address,
        order_number: newOrder.order_number,
        placed_at: newOrder.placed_at,
        order_items: (newOrder.order_items || []).slice(0, 5).map((it) => ({
          id: it.id,
          name_snapshot: it.name_snapshot,
          sku_snapshot: it.sku_snapshot,
          unit_price: it.unit_price,
          qty: it.qty,
        })),
      };
      const existingCookieOrders = await getFallbackOrders(req.cookies);
      const updatedCookieOrders = [compactCookieOrder, ...existingCookieOrders].slice(0, 3);
      const ordersToken = await signDataToken(updatedCookieOrders);

      const emailResult =
        initialStatus === "new"
          ? await sendOrderConfirmationEmail(newOrder)
          : { sent: false, skippedReason: "awaiting_payment_verification" };

      revalidatePath("/admin/orders");
      revalidatePath("/admin/customers");
      revalidatePath("/admin/dashboard");
      revalidatePath("/account/orders");

      const response = NextResponse.json({
        success: true,
        orderId: fallbackOrderId,
        orderNumber,
        total,
        order: newOrder,
        razorpayOrderId: null,
        razorpayKeyId: razorpayKeyId || "rzp_test_placeholder",
        fallbackOrder: true,
        emailSent: emailResult.sent,
        emailStatus: emailResult.skippedReason || emailResult.error || (emailResult.sent ? "sent" : undefined),
      });

      response.cookies.set(FALLBACK_ORDERS_COOKIE, ordersToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: ADMIN_SESSION_TTL_SECONDS,
      });

      return response;
    };

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    if (!supabaseUrl || supabaseUrl.includes("placeholder") || isSupabaseCircuitOpen()) {
      return await persistToSharedFallbackStore();
    }

    const adminClient = createAdminClient();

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
          const {
            data: { users },
          } = await adminClient.auth.admin.listUsers();
          const matched = users?.find((u) => u.email?.toLowerCase() === contact.email?.toLowerCase());
          if (matched?.id) {
            userId = matched.id;
          }
        }
      } catch {
        // Continue
      }
    }

    let dbOrderId: string = `ord-${Date.now()}`;

    const { data: orderData, error: orderError } = await withTimeout(
      Promise.resolve(
        adminClient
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
            placed_at: placedAt,
          })
          .select("id, order_number")
          .single()
      ),
      3500,
      "Checkout DB insert timeout"
    ).catch((err) => ({ data: null, error: err }));

    if (orderError) {
      if (isSupabaseReachabilityError(orderError)) {
        return await persistToSharedFallbackStore();
      }
      console.error("CRITICAL: Failed to insert order into Supabase:", orderError);
      throw new Error(`Database error saving order: ${orderError.message}`);
    }

    if (orderData?.id) {
      dbOrderId = orderData.id;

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

      await adminClient.from("order_status_history").insert({
        order_id: dbOrderId,
        status: initialStatus,
        note: isTestMode
          ? "Order confirmed (instant checkout verification)."
          : "Order initiated. Awaiting payment.",
      });
    }

    const canonicalOrder: FallbackOrderRecord = {
      id: dbOrderId,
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
      order_number: orderData?.order_number || orderNumber,
      placed_at: placedAt,
      order_items: mappedOrderItems,
    };

    // Keep fallback mirror synced in case admin/dashboard/customers need instant lookup
    saveFallbackOrder(canonicalOrder);
    upsertFallbackCustomer({
      id: userId,
      email: contact.email,
      fullName: shippingAddress.name,
      phone: contact.phone || shippingAddress.phone,
      joinedAt: placedAt,
    });

    let razorpayOrderId = null;

    if (!isTestMode && !isDirectOfflineOrder) {
      try {
        const auth = Buffer.from(`${razorpayKeyId}:${razorpayKeySecret}`).toString("base64");
        const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Basic ${auth}`,
          },
          body: JSON.stringify({
            amount: total * 100,
            currency: "INR",
            receipt: `rcpt_${orderData?.order_number || orderNumber}`,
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

    const emailResult =
      initialStatus === "new"
        ? await sendOrderConfirmationEmail(canonicalOrder)
        : { sent: false, skippedReason: "awaiting_payment_verification" };

    revalidatePath("/admin/orders");
    revalidatePath("/admin/dashboard");
    revalidatePath("/account/orders");

    return NextResponse.json({
      success: true,
      orderId: dbOrderId,
      orderNumber: orderData?.order_number || orderNumber,
      total,
      order: canonicalOrder,
      razorpayOrderId,
      razorpayKeyId: razorpayKeyId || "rzp_test_placeholder",
      emailSent: emailResult.sent,
      emailStatus: emailResult.skippedReason || emailResult.error || (emailResult.sent ? "sent" : undefined),
    });
  } catch (err: any) {
    console.error("Error in create-order route:", err);
    return NextResponse.json({ error: err.message || "Failed to create order" }, { status: 500 });
  }
}
