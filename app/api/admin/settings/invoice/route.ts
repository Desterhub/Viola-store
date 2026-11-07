import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { DEFAULT_INVOICE_CONFIG, InvoiceCustomizationConfig } from "@/lib/constants/invoiceConfig";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const adminClient = createAdminClient();

    // Query settings table where key = 'invoice_customization'
    const { data: row, error } = await adminClient
      .from("settings")
      .select("*")
      .eq("key", "invoice_customization")
      .maybeSingle();

    if (error) {
      console.warn("Could not fetch invoice settings from Supabase:", error.message);
    }

    if (row) {
      const savedConfig = (row as any).value || (row as any).jsonb || (row as any).data;
      if (savedConfig && typeof savedConfig === "object") {
        return NextResponse.json({
          config: {
            ...DEFAULT_INVOICE_CONFIG,
            ...savedConfig,
            company: { ...DEFAULT_INVOICE_CONFIG.company, ...(savedConfig.company || {}) },
            watermark: { ...DEFAULT_INVOICE_CONFIG.watermark, ...(savedConfig.watermark || {}) },
            signature: { ...DEFAULT_INVOICE_CONFIG.signature, ...(savedConfig.signature || {}) },
            bankDetails: { ...DEFAULT_INVOICE_CONFIG.bankDetails, ...(savedConfig.bankDetails || {}) },
          },
        });
      }
    }

    return NextResponse.json({ config: DEFAULT_INVOICE_CONFIG });
  } catch (err: any) {
    console.error("GET /api/admin/settings/invoice error:", err);
    return NextResponse.json({ config: DEFAULT_INVOICE_CONFIG });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const adminClient = createAdminClient();

    const merged: InvoiceCustomizationConfig = {
      ...DEFAULT_INVOICE_CONFIG,
      ...body,
      company: { ...DEFAULT_INVOICE_CONFIG.company, ...(body.company || {}) },
      watermark: { ...DEFAULT_INVOICE_CONFIG.watermark, ...(body.watermark || {}) },
      signature: { ...DEFAULT_INVOICE_CONFIG.signature, ...(body.signature || {}) },
      bankDetails: { ...DEFAULT_INVOICE_CONFIG.bankDetails, ...(body.bankDetails || {}) },
      declarationText: body.declarationText ?? DEFAULT_INVOICE_CONFIG.declarationText,
      warrantyText: body.warrantyText ?? DEFAULT_INVOICE_CONFIG.warrantyText,
    };

    // The Supabase settings table schema is: key TEXT PRIMARY KEY, value JSONB NOT NULL
    const { error } = await adminClient
      .from("settings")
      .upsert(
        {
          key: "invoice_customization",
          value: merged,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );

    if (error) {
      console.error("Failed to save invoice customization settings to Supabase:", error);
      return NextResponse.json(
        { error: error.message || "Failed to persist to database" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, config: merged });
  } catch (err: any) {
    console.error("POST /api/admin/settings/invoice error:", err);
    return NextResponse.json(
      { error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
