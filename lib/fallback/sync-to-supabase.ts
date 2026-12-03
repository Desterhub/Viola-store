import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseCircuitOpen, withTimeout } from "@/lib/supabase/fetch";
import type { FallbackOrderRecord } from "@/lib/fallback/orders-store";

const VALID_ORDER_STATUSES = new Set([
  "pending_payment",
  "new",
  "processing",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
  "returned",
  "refunded",
]);

const VALID_PAYMENT_STATUSES = new Set(["pending", "paid", "failed", "refunded"]);
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface FallbackRecoveryResult {
  dbReachable: boolean;
  restoredCount: number;
  skippedCount: number;
  restoredOrderNumbers: number[];
}

/**
 * Safely migrates genuine fallback orders (from signed browser cookies or /tmp store)
 * into Supabase PostgreSQL, deduplicating by order_number.
 */
export async function syncFallbackOrdersToSupabase(
  candidates: FallbackOrderRecord[]
): Promise<FallbackRecoveryResult> {
  if (!Array.isArray(candidates) || candidates.length === 0) {
    return {
      dbReachable: true,
      restoredCount: 0,
      skippedCount: 0,
      restoredOrderNumbers: [],
    };
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  if (!supabaseUrl || supabaseUrl.includes("placeholder") || isSupabaseCircuitOpen()) {
    return {
      dbReachable: false,
      restoredCount: 0,
      skippedCount: candidates.length,
      restoredOrderNumbers: [],
    };
  }

  try {
    const adminClient = createAdminClient();
    const { data: existingRows, error: existingErr } = await withTimeout(
      Promise.resolve(adminClient.from("orders").select("order_number")),
      3500,
      "Recovery existing orders lookup timeout"
    );

    if (existingErr) {
      return {
        dbReachable: false,
        restoredCount: 0,
        skippedCount: candidates.length,
        restoredOrderNumbers: [],
      };
    }

    const existingNums = new Set<number>(
      (existingRows || [])
        .map((r: any) => Number(r.order_number))
        .filter((n: number) => Number.isFinite(n) && n > 0)
    );

    const { data: profileRows } = await adminClient.from("profiles").select("id");
    const validProfileIds = new Set<string>(
      (profileRows || []).map((p: any) => String(p.id))
    );

    let restoredCount = 0;
    let skippedCount = 0;
    const restoredOrderNumbers: number[] = [];

    for (const order of candidates) {
      const orderNum = Number(order?.order_number);
      if (!orderNum || !Number.isFinite(orderNum) || existingNums.has(orderNum)) {
        skippedCount += 1;
        continue;
      }

      const rawStatus = String(order.status || "new").toLowerCase();
      const safeStatus = VALID_ORDER_STATUSES.has(rawStatus) ? rawStatus : "new";

      const rawPaymentStatus = String(order.payment_status || "pending").toLowerCase();
      const safePaymentStatus = VALID_PAYMENT_STATUSES.has(rawPaymentStatus)
        ? rawPaymentStatus
        : "pending";

      const safeUserId =
        order.user_id && UUID_REGEX.test(String(order.user_id)) && validProfileIds.has(String(order.user_id))
          ? String(order.user_id)
          : null;

      const subtotal = Math.max(0, Number(order.subtotal ?? order.total ?? 0) || 0);
      const shippingFee = Math.max(0, Number(order.shipping_fee ?? 0) || 0);
      const discount = Math.max(0, Number(order.discount ?? 0) || 0);
      const tax = Math.max(0, Number(order.tax ?? Math.round((subtotal * 18) / 118)) || 0);
      const total = Math.max(0, Number(order.total ?? subtotal) || 0);

      const { data: inserted, error: insertErr } = await adminClient
        .from("orders")
        .insert({
          order_number: orderNum,
          user_id: safeUserId,
          email: order.email || "customer@violaaudio.in",
          phone: order.phone || order.shipping_address?.phone || "—",
          status: safeStatus,
          subtotal,
          shipping_fee: shippingFee,
          discount,
          tax,
          total,
          payment_method: order.payment_method || "cod",
          payment_status: safePaymentStatus,
          shipping_address: order.shipping_address || {},
          tracking_number: order.tracking_number || null,
          courier: order.courier || null,
          placed_at: order.placed_at || new Date().toISOString(),
        })
        .select("id")
        .single();

      if (insertErr || !inserted?.id) {
        skippedCount += 1;
        continue;
      }

      existingNums.add(orderNum);

      const items = Array.isArray(order.order_items) ? order.order_items : [];
      if (items.length > 0) {
        await adminClient.from("order_items").insert(
          items.map((it) => ({
            order_id: inserted.id,
            product_id: null,
            name_snapshot: it.name_snapshot || "VIOLA Audio Gear",
            sku_snapshot: it.sku_snapshot || "VLA-SKU",
            image_snapshot: it.image_snapshot || null,
            variant_label: it.variant_label || null,
            unit_price: Math.max(0, Number(it.unit_price) || 0),
            qty: Math.max(1, Number(it.qty) || 1),
          }))
        );
      }

      await adminClient.from("order_status_history").insert({
        order_id: inserted.id,
        status: safeStatus,
        note: "Recovered from signed browser/fallback order snapshot after DB resume.",
      });

      restoredCount += 1;
      restoredOrderNumbers.push(orderNum);
    }

    return {
      dbReachable: true,
      restoredCount,
      skippedCount,
      restoredOrderNumbers,
    };
  } catch {
    return {
      dbReachable: false,
      restoredCount: 0,
      skippedCount: candidates.length,
      restoredOrderNumbers: [],
    };
  }
}
