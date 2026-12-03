import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseCircuitOpen, withTimeout } from "@/lib/supabase/fetch";
import {
  deleteFallbackOrder,
  getFallbackOrdersList,
  updateFallbackOrder,
  type FallbackOrderRecord,
} from "@/lib/fallback/orders-store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    let dbConnected = false;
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
          3500,
          "Admin orders timeout"
        );

        if (!error && Array.isArray(orders)) {
          dbConnected = true;
          dbOrders = orders as FallbackOrderRecord[];
        }
      } catch {
        // Use server fallback if Supabase is unreachable
      }
    }

    const orders = dbConnected ? dbOrders : getFallbackOrdersList();
    return NextResponse.json(
      { orders, dbConnected },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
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
          3500,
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
              2500,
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

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    let orderId = searchParams.get("orderId") || "";
    if (!orderId) {
      try {
        const body = await req.json();
        orderId = String(body?.orderId || "");
      } catch {
        // Ignore empty body
      }
    }

    const cleanTarget = orderId.trim();
    if (!cleanTarget) {
      return NextResponse.json({ error: "Missing orderId" }, { status: 400 });
    }

    const deletedFallback = deleteFallbackOrder(cleanTarget);
    let dbDeleted = false;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    if (supabaseUrl && !supabaseUrl.includes("placeholder") && !isSupabaseCircuitOpen()) {
      try {
        const adminClient = createAdminClient();
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        const numCandidate = parseInt(cleanTarget.replace(/\D/g, ""), 10);

        const delQuery = uuidRegex.test(cleanTarget)
          ? adminClient.from("orders").delete().eq("id", cleanTarget).select("id")
          : adminClient.from("orders").delete().eq("order_number", numCandidate || 0).select("id");

        const { data, error } = await withTimeout(
          Promise.resolve(delQuery),
          3500,
          "Admin order delete timeout"
        );

        if (!error && Array.isArray(data) && data.length > 0) {
          dbDeleted = true;
        } else if (error && !deletedFallback) {
          return NextResponse.json({ error: error.message }, { status: 500 });
        }
      } catch (err: any) {
        if (!deletedFallback) {
          return NextResponse.json(
            { error: err?.message || "Failed to delete order" },
            { status: 500 }
          );
        }
      }
    }

    revalidatePath("/admin/orders");
    revalidatePath("/admin/customers");
    revalidatePath("/admin/dashboard");
    revalidatePath("/account/orders");
    revalidatePath("/account/dashboard");

    return NextResponse.json({ success: true, deleted: dbDeleted || deletedFallback });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to delete order" }, { status: 500 });
  }
}
