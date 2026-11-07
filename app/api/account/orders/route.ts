import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ orders: [], message: "Unauthenticated" }, { status: 401 });
    }

    const adminClient = createAdminClient();

    // Fetch user profile for name and phone
    const { data: profile } = await adminClient
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    const userEmail = user.email?.toLowerCase();
    const userPhone = profile?.phone || "";

    // Build filter: match user_id OR email OR phone
    let query = adminClient
      .from("orders")
      .select("*, order_items(*)")
      .order("placed_at", { ascending: false });

    if (userEmail && userPhone) {
      query = query.or(`user_id.eq.${user.id},email.ilike.${userEmail},phone.eq.${userPhone}`);
    } else if (userEmail) {
      query = query.or(`user_id.eq.${user.id},email.ilike.${userEmail}`);
    } else {
      query = query.eq("user_id", user.id);
    }

    const { data: orders, error } = await query;

    if (error) {
      console.error("Error fetching account orders:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Auto-link any orders that matched by email/phone but lacked user_id
    if (orders && orders.length > 0) {
      const unlinked = orders.filter((o) => !o.user_id || o.user_id !== user.id);
      if (unlinked.length > 0) {
        for (const o of unlinked) {
          await adminClient.from("orders").update({ user_id: user.id }).eq("id", o.id);
        }
      }
    }

    return NextResponse.json({ orders: orders || [] });
  } catch (err: any) {
    console.error("Account orders route error:", err);
    return NextResponse.json({ error: err.message || "Failed to load orders" }, { status: 500 });
  }
}

