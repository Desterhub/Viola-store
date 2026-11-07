import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const adminClient = createAdminClient();

    const { data: orders, error } = await adminClient
      .from("orders")
      .select("*, order_items(*)")
      .order("placed_at", { ascending: false });

    if (error) {
      console.error("Admin orders fetch error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ orders: orders || [] });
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

    const adminClient = createAdminClient();

    const updatePayload: any = {};
    if (status) updatePayload.status = status.toLowerCase();
    if (trackingNumber !== undefined) updatePayload.tracking_number = trackingNumber;
    if (courier !== undefined) updatePayload.courier = courier;

    const { data: updated, error } = await adminClient
      .from("orders")
      .update(updatePayload)
      .eq("id", orderId)
      .select()
      .single();

    if (error) {
      console.error("Admin order update error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Insert history
    if (status) {
      await adminClient.from("order_status_history").insert({
        order_id: orderId,
        status: status.toLowerCase(),
        note: note || `Status updated to ${status} via Admin Portal. Tracking: ${trackingNumber || "N/A"}`,
      });
    }

    return NextResponse.json({ success: true, order: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to update order" }, { status: 500 });
  }
}

