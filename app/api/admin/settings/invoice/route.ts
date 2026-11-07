import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  DEFAULT_INVOICE_CONFIG,
  InvoiceCustomizationConfig,
  TemplateVersionRecord,
  mergeInvoiceConfig,
} from "@/lib/constants/invoiceConfig";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const adminClient = createAdminClient();

    // 1. Query active published invoice customization settings
    const { data: row, error } = await adminClient
      .from("settings")
      .select("*")
      .eq("key", "invoice_customization")
      .maybeSingle();

    if (error) {
      console.warn("Could not fetch invoice settings from Supabase:", error.message);
    }

    let activeConfig = DEFAULT_INVOICE_CONFIG;
    if (row) {
      const savedConfig = (row as any).value || (row as any).jsonb || (row as any).data;
      if (savedConfig && typeof savedConfig === "object") {
        activeConfig = mergeInvoiceConfig(savedConfig);
      }
    }

    // 2. Query template version history
    const { data: historyRow } = await adminClient
      .from("settings")
      .select("*")
      .eq("key", "invoice_template_history")
      .maybeSingle();

    let versions: TemplateVersionRecord[] = [];
    if (historyRow) {
      const rawHistory = (historyRow as any).value || (historyRow as any).jsonb;
      if (Array.isArray(rawHistory)) {
        versions = rawHistory;
      }
    }

    return NextResponse.json({
      config: activeConfig,
      versions,
    });
  } catch (err: any) {
    console.error("GET /api/admin/settings/invoice error:", err);
    return NextResponse.json({ config: DEFAULT_INVOICE_CONFIG, versions: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const adminClient = createAdminClient();

    // Check for special action: restore a previous version or reset
    if (body.action === "restore_version" && body.versionConfig) {
      const restored = mergeInvoiceConfig(body.versionConfig);

      const { error: upsertErr } = await adminClient
        .from("settings")
        .upsert(
          {
            key: "invoice_customization",
            value: restored,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "key" }
        );

      if (upsertErr) {
        return NextResponse.json({ error: upsertErr.message }, { status: 500 });
      }

      return NextResponse.json({ success: true, config: restored });
    }

    if (body.action === "reset_defaults") {
      const { error: resetErr } = await adminClient
        .from("settings")
        .upsert(
          {
            key: "invoice_customization",
            value: DEFAULT_INVOICE_CONFIG,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "key" }
        );

      if (resetErr) {
        return NextResponse.json({ error: resetErr.message }, { status: 500 });
      }

      return NextResponse.json({ success: true, config: DEFAULT_INVOICE_CONFIG });
    }

    // Standard Save & Publish
    const merged: InvoiceCustomizationConfig = mergeInvoiceConfig(body.config || body);

    // Save active configuration to Supabase settings table
    const { error: saveErr } = await adminClient
      .from("settings")
      .upsert(
        {
          key: "invoice_customization",
          value: merged,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );

    if (saveErr) {
      console.error("Failed to save invoice settings to Supabase:", saveErr);
      return NextResponse.json(
        { error: saveErr.message || "Failed to persist invoice settings to database" },
        { status: 500 }
      );
    }

    // Append to template version history
    try {
      const { data: historyRow } = await adminClient
        .from("settings")
        .select("*")
        .eq("key", "invoice_template_history")
        .maybeSingle();

      const existingVersions: TemplateVersionRecord[] = (historyRow as any)?.value || [];
      const newVersionNum = existingVersions.length > 0 ? existingVersions[0].version + 1 : 1;

      const newVersionRecord: TemplateVersionRecord = {
        id: `ver-${Date.now()}`,
        version: newVersionNum,
        name: body.versionName || `Version ${newVersionNum}`,
        savedAt: new Date().toISOString(),
        adminName: body.adminName || "Admin",
        summary: body.versionSummary || "Custom invoice layout & branding updates",
        config: merged,
      };

      const updatedHistory = [newVersionRecord, ...existingVersions].slice(0, 20); // keep last 20 revisions

      await adminClient.from("settings").upsert(
        {
          key: "invoice_template_history",
          value: updatedHistory,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );
    } catch (historyErr) {
      console.warn("Could not append to template history:", historyErr);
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
