import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseCircuitOpen, withTimeout } from "@/lib/supabase/fetch";
import { getFallbackOrders } from "@/lib/auth/admin-session";
import {
  getFallbackOrdersList,
  mergeOrdersDeduplicated,
  updateFallbackOrder,
  type FallbackOrderRecord,
} from "@/lib/fallback/orders-store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const cookieOrders = (await getFallbackOrders(req.cookies)) as FallbackOrderRecord[];
    const fallbackOrders = getFallbackOrdersList(cookieOrders);

    let dbOrders: FallbackOrderRecord[] = [];
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";

    if (supabaseUrl && !supabaseUrl.includes("placeholder") && !isSupabaseCircuitOpen()) {
      try {
        const adminClient = createAdminClient();
        const { data: orders, error } = await withTimeout(
          Promise.resolve(
            adminClient
              .from("orders")
              .select("*, order_items(*)")
              .order("placed_at", { ascending: false })
          ),
          800,
          "Admin orders timeout"
        );

        if (!error && Array.isArray(orders)) {
          dbOrders = orders as FallbackOrderRecord[];
        }
      } catch {
        // Use fallback orders if Supabase is unreachable or timed out
      }
    }

    const merged = mergeOrdersDeduplicated(dbOrders, fallbackOrders);
    return NextResponse.json({ orders: merged });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to load admin orders" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { orderId, status, trackingNumber, courier, note } = body;

    if (!orderId) {
      return NextResponse.json({ error: "Missing orderId" }, { status: 400 });
    }

    const updatePayload: any = {};
    if (status) updatePayload.status = status.toLowerCase();
    if (trackingNumber !== undefined) updatePayload.tracking_number = trackingNumber;
    if (courier !== undefined) updatePayload.courier = courier;

    const updatedFallback = updateFallbackOrder(String(orderId), updatePayload);
    let dbUpdated: any = null;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    if (supabaseUrl && !supabaseUrl.includes("placeholder") && !isSupabaseCircuitOpen()) {
      try {
        const adminClient = createAdminClient();
        const { data: updated, error } = await withTimeout(
          Promise.resolve(
            adminClient
              .from("orders")
              .update(updatePayload)
              .eq("id", orderId)
              .select()
              .maybeSingle()
          ),
          800,
          "Admin order update timeout"
        );

        if (!error && updated) {
          dbUpdated = updated;
          if (status) {
            await withTimeout(
              Promise.resolve(
                adminClient.from("order_status_history").insert({
                  order_id: orderId,
                  status: status.toLowerCase(),
                  note:
                    note ||
                    `Status updated to ${status} via Admin Portal. Tracking: ${trackingNumber || "N/A"}`,
                })
              ),
              600,
              "Order history timeout"
            ).catch(() => {});
          }
        } else if (error && !updatedFallback) {
          return NextResponse.json({ error: error.message }, { status: 500 });
        }
      } catch (err: any) {
        if (!updatedFallback) {
          return NextResponse.json({ error: err.message || "Failed to update order" }, { status: 500 });
        }
      }
    }

    revalidatePath("/admin/orders");
    revalidatePath("/admin/dashboard");
    revalidatePath("/account/orders");

    return NextResponse.json({ success: true, order: dbUpdated || updatedFallback });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to update order" }, { status: 500 });
  }
}
