import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { DEFAULT_INVOICE_CONFIG } from "@/lib/constants/invoiceConfig";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const adminClient = createAdminClient();

    const { data: row } = await adminClient
      .from("settings")
      .select("jsonb")
      .eq("key", "invoice_customization")
      .maybeSingle();

    if (row?.jsonb) {
      return NextResponse.json({ config: { ...DEFAULT_INVOICE_CONFIG, ...row.jsonb } });
    }

    return NextResponse.json({ config: DEFAULT_INVOICE_CONFIG });
  } catch (err: any) {
    return NextResponse.json({ config: DEFAULT_INVOICE_CONFIG });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const adminClient = createAdminClient();

    const merged = { ...DEFAULT_INVOICE_CONFIG, ...body };

    const { error } = await adminClient
      .from("settings")
      .upsert({
        key: "invoice_customization",
        jsonb: merged,
      });

    if (error) {
      console.error("Failed to save invoice customization settings:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, config: merged });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
