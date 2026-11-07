import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ addresses: [], message: "Unauthenticated" }, { status: 401 });
    }

    const adminClient = createAdminClient();

    // Query addresses for this user
    const { data: addresses, error } = await adminClient
      .from("addresses")
      .select("*")
      .eq("user_id", user.id)
      .order("is_default", { ascending: false });

    if (error) {
      console.error("Error fetching user addresses:", error);
      return NextResponse.json({ addresses: [], error: error.message }, { status: 500 });
    }

    return NextResponse.json({ addresses: addresses || [] });
  } catch (err: any) {
    console.error("Addresses route error:", err);
    return NextResponse.json({ addresses: [], error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
    }

    const body = await req.json();
    const { name, phone, line1, line2, city, state, pincode, is_default } = body;

    if (!name || !phone || !line1 || !pincode) {
      return NextResponse.json({ error: "Missing required address fields" }, { status: 400 });
    }

    const adminClient = createAdminClient();

    if (is_default) {
      // Unset previous defaults
      await adminClient.from("addresses").update({ is_default: false }).eq("user_id", user.id);
    }

    const { data: newAddress, error } = await adminClient
      .from("addresses")
      .insert({
        user_id: user.id,
        name,
        phone,
        line1,
        line2: line2 || null,
        city: city || "Mumbai",
        state: state || "Maharashtra",
        pincode,
        is_default: Boolean(is_default),
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ address: newAddress });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

