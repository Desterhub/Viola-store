"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Save,
  CheckCircle2,
  FileCheck,
  Building,
  Image as ImageIcon,
  RotateCcw,
  Printer,
  Sparkles,
  Sliders,
  ShieldCheck,
  Award,
  Move,
  Palette,
  Landmark,
  History,
  FileText,
  Eye,
  Undo2,
  ZoomIn,
} from "lucide-react";
import {
  DEFAULT_INVOICE_CONFIG,
  InvoiceCustomizationConfig,
  TemplateVersionRecord,
  mergeInvoiceConfig,
} from "@/lib/constants/invoiceConfig";
import { ViolaTaxInvoice, InvoiceOrderData } from "@/components/invoice/ViolaTaxInvoice";
import { toast } from "sonner";

type ActiveTab =
  | "branding"
  | "company"
  | "watermark"
  | "colors"
  | "signature"
  | "banking"
  | "versions";

export default function AdminInvoiceSettingsPage() {
  const [config, setConfig] = useState<InvoiceCustomizationConfig>(DEFAULT_INVOICE_CONFIG);
  const [versions, setVersions] = useState<TemplateVersionRecord[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>("branding");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDraggingWatermark, setIsDraggingWatermark] = useState(false);
  const [testScenario, setTestScenario] = useState<"intra" | "inter">("intra");

  // Initial load from localStorage & server
  useEffect(() => {
    // 1. Instant local storage cache
    try {
      const cached = localStorage.getItem("viola_invoice_config");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === "object") {
          setConfig(mergeInvoiceConfig(parsed));
        }
      }
    } catch {}

    // 2. Fetch server-persisted configuration & version history
    async function fetchSettings() {
      try {
        const res = await fetch("/api/admin/settings/invoice");
        if (res.ok) {
          const json = await res.json();
          if (json.config) {
            const merged = mergeInvoiceConfig(json.config);
            setConfig(merged);
            try {
              localStorage.setItem("viola_invoice_config", JSON.stringify(merged));
            } catch {}
          }
          if (json.versions) {
            setVersions(json.versions);
          }
        }
      } catch {
        // Fallback
      } finally {
        setLoading(false);
      }
    }
    fetchSettings();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      // 1. Instantly store to localStorage as resilient cache
      try {
        localStorage.setItem("viola_invoice_config", JSON.stringify(config));
      } catch {}

      // 2. Persist to Supabase database with version history snapshot
      const res = await fetch("/api/admin/settings/invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          config,
          versionName: `Custom Template (${new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })})`,
          versionSummary: `Updated ${activeTab} settings, watermark & legal IDs`,
          adminName: "Viola Admin",
        }),
      });

      const responseData = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(responseData.error || "Failed to save settings to database");
      }

      if (responseData.config) {
        const merged = mergeInvoiceConfig(responseData.config);
        setConfig(merged);
        try {
          localStorage.setItem("viola_invoice_config", JSON.stringify(merged));
        } catch {}
      }

      // Refresh versions
      try {
        const historyRes = await fetch("/api/admin/settings/invoice");
        const historyJson = await historyRes.json();
        if (historyJson.versions) setVersions(historyJson.versions);
      } catch {}

      toast.success("Invoice settings & digital signature published successfully!");
    } catch (err: any) {
      console.error("Save settings error:", err);
      toast.error(err.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleResetToApprovedReference = async () => {
    if (confirm("Reset all settings to the approved VIOLA Master Reference Design?")) {
      setConfig(DEFAULT_INVOICE_CONFIG);
      try {
        localStorage.setItem("viola_invoice_config", JSON.stringify(DEFAULT_INVOICE_CONFIG));
        await fetch("/api/admin/settings/invoice", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "reset_defaults" }),
        });
      } catch {}
      toast.info("Restored to Approved VIOLA Master Template");
    }
  };

  const handleRestoreVersion = async (record: TemplateVersionRecord) => {
    if (confirm(`Restore ${record.name} (saved ${new Date(record.savedAt).toLocaleDateString()})?`)) {
      const merged = mergeInvoiceConfig(record.config);
      setConfig(merged);
      try {
        localStorage.setItem("viola_invoice_config", JSON.stringify(merged));
        await fetch("/api/admin/settings/invoice", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "restore_version",
            versionConfig: record.config,
          }),
        });
      } catch {}
      toast.success(`Restored to ${record.name}`);
    }
  };

  // Sample order for real-time live A4 preview
  const sampleOrder: InvoiceOrderData = {
    order_number: 53348,
    placed_at: new Date().toISOString(),
    payment_method: "RAZORPAY",
    payment_status: "PAID",
    total: 125000,
    shipping_fee: 0,
    shipping_address: {
      name: "Harsh Shah",
      phone: "9867000323",
      line1: "A-12, Tej Kiran Society, Ram Mandir Road",
      line2: "Vile Parle (East), Near Gawade Hospital",
      city: testScenario === "intra" ? "Mumbai" : "Bengaluru",
      state: testScenario === "intra" ? "Maharashtra" : "Karnataka",
      pincode: testScenario === "intra" ? "400057" : "560001",
    },
    order_items: [
      {
        id: "item-1",
        name_snapshot: "PM7000N Integrated Amplifier",
        sku_snapshot: "SKU-prod-amp",
        qty: 1,
        unit_price: 125000,
        hsn: "8518",
      },
    ],
  };

  const currentTopPercent = config.watermark.topPercent !== undefined ? config.watermark.topPercent : 50;

  const handleWatermarkDrag = (newTopPercent: number) => {
    setConfig((prev) => ({
      ...prev,
      watermark: {
        ...prev.watermark,
        verticalPosition: "custom",
        topPercent: newTopPercent,
      },
    }));
  };

  const handlePrintTest = () => {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.src = "/api/orders/53348/invoice";
    document.body.appendChild(iframe);
    iframe.onload = () => {
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => {
          document.body.removeChild(iframe);
        }, 1500);
      }, 300);
    };
  };

  return (
    <div className="space-y-6">
      {/* =========================================================================
          TOP ACTION BAR
          ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#EBE5DB] gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/settings"
            className="p-2 rounded-full hover:bg-[#FAF6F0] text-[#736E67] hover:text-[#181614] transition-colors"
          >
            <ArrowLeft className="w-5 h-5 stroke-[1.5]" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-serif text-[#181614] flex items-center gap-2">
              <span>Bill &amp; Invoice Customization Portal</span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-[#581825] text-white">
                VIOLA Master Edition
              </span>
            </h1>
            <p className="text-xs text-[#736E67]">
              Configure digital signature, watermark visibility, company address, and layout for all customer bills.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleResetToApprovedReference}
            className="h-9 px-4 rounded-full border border-[#EBE5DB] text-xs font-medium text-[#736E67] hover:bg-[#FAF6F0] transition-colors cursor-pointer"
            title="Reset to approved Master Reference Design"
          >
            Reset to Approved Reference
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="h-9 px-6 bg-[#581825] text-white hover:bg-[#46121C] rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? "Publishing..." : "Save & Publish"}</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          MAIN WORKSPACE GRID: LEFT CONTROLS (7 COLS) | RIGHT LIVE A4 CANVAS (5 COLS)
          ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Comprehensive Control Tabs & Forms (6 cols) */}
        <div className="lg:col-span-6 space-y-4">
          
          {/* Section Navigation Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-[#EBE5DB] text-xs font-medium text-[#736E67] scrollbar-none">
            <button
              onClick={() => setActiveTab("branding")}
              className={`px-3 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                activeTab === "branding"
                  ? "bg-[#581825] text-white font-semibold shadow-xs"
                  : "hover:bg-[#FAF6F0] text-[#736E67]"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Branding &amp; Header</span>
            </button>

            <button
              onClick={() => setActiveTab("company")}
              className={`px-3 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                activeTab === "company"
                  ? "bg-[#581825] text-white font-semibold shadow-xs"
                  : "hover:bg-[#FAF6F0] text-[#736E67]"
              }`}
            >
              <Building className="w-3.5 h-3.5" />
              <span>Company &amp; Legal</span>
            </button>

            <button
              onClick={() => setActiveTab("watermark")}
              className={`px-3 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                activeTab === "watermark"
                  ? "bg-[#581825] text-white font-semibold shadow-xs"
                  : "hover:bg-[#FAF6F0] text-[#736E67]"
              }`}
            >
              <Move className="w-3.5 h-3.5" />
              <span>Watermark Studio</span>
            </button>

            <button
              onClick={() => setActiveTab("colors")}
              className={`px-3 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                activeTab === "colors"
                  ? "bg-[#581825] text-white font-semibold shadow-xs"
                  : "hover:bg-[#FAF6F0] text-[#736E67]"
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Colors &amp; Styling</span>
            </button>

            <button
              onClick={() => setActiveTab("signature")}
              className={`px-3 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                activeTab === "signature"
                  ? "bg-[#581825] text-white font-semibold shadow-xs"
                  : "hover:bg-[#FAF6F0] text-[#736E67]"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Digital Signature</span>
            </button>

            <button
              onClick={() => setActiveTab("banking")}
              className={`px-3 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                activeTab === "banking"
                  ? "bg-[#581825] text-white font-semibold shadow-xs"
                  : "hover:bg-[#FAF6F0] text-[#736E67]"
              }`}
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>Bank &amp; Footer</span>
            </button>

            <button
              onClick={() => setActiveTab("versions")}
              className={`px-3 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                activeTab === "versions"
                  ? "bg-[#581825] text-white font-semibold shadow-xs"
                  : "hover:bg-[#FAF6F0] text-[#736E67]"
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>History ({versions.length})</span>
            </button>
          </div>

          {/* TAB 1: BRANDING & HEADER */}
          {activeTab === "branding" && (
            <div className="bg-white rounded-2xl border border-[#EBE5DB] p-5 space-y-4 shadow-subtle text-xs">
              <div className="flex items-center gap-2 border-b border-[#EBE5DB] pb-3">
                <Sparkles className="w-4 h-4 text-[#581825]" />
                <h2 className="font-serif font-semibold text-sm text-[#181614]">
                  Section A: Brand Header &amp; Statutory Badge
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#181614] mb-1">Brand Wordmark</label>
                  <input
                    type="text"
                    value={config.header?.brandName || "VIOLA"}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        header: { ...config.header, brandName: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#181614] mb-1">Brand Tagline</label>
                  <input
                    type="text"
                    value={config.header?.tagline || "PREMIUM AUDIO & ACOUSTIC RETAIL"}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        header: { ...config.header, tagline: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#181614] mb-1">Invoice Document Title</label>
                  <input
                    type="text"
                    value={config.header?.title || "TAX INVOICE"}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        header: { ...config.header, title: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#181614] mb-1">Recipient Badge Text</label>
                  <input
                    type="text"
                    value={config.header?.badgeText || "ORIGINAL FOR RECIPIENT"}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        header: { ...config.header, badgeText: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#181614] mb-1">Statutory Rule Reference</label>
                <input
                  type="text"
                  value={config.header?.statutoryReference || "(Issued under Rule 46 of CGST Rules, 2017)"}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      header: { ...config.header, statutoryReference: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#181614] mb-1">Header Logo URL</label>
                  <input
                    type="text"
                    value={config.header?.logoUrl || "/assets/viola_logo.svg"}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        header: { ...config.header, logoUrl: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#181614] mb-1">Logo Width ({config.header?.logoWidthPx || 96}px)</label>
                  <input
                    type="range"
                    min="60"
                    max="140"
                    value={config.header?.logoWidthPx || 96}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        header: { ...config.header, logoWidthPx: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-[#581825] mt-2 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: COMPANY & LEGAL */}
          {activeTab === "company" && (
            <div className="bg-white rounded-2xl border border-[#EBE5DB] p-5 space-y-4 shadow-subtle text-xs">
              <div className="flex items-center gap-2 border-b border-[#EBE5DB] pb-3">
                <Building className="w-4 h-4 text-[#581825]" />
                <h2 className="font-serif font-semibold text-sm text-[#181614]">
                  Section B: Registered Company Details &amp; Tax IDs
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#181614] mb-1">Company Legal Entity</label>
                  <input
                    type="text"
                    value={config.company?.legalEntity}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        company: { ...config.company, legalEntity: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#181614] mb-1">Studio Address</label>
                  <input
                    type="text"
                    value={config.company?.studioAddress}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        company: { ...config.company, studioAddress: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-[#181614] mb-1">GSTIN</label>
                  <input
                    type="text"
                    value={config.company?.gstin}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        company: { ...config.company, gstin: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] font-mono focus:outline-none focus:border-[#581825]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#181614] mb-1">CIN</label>
                  <input
                    type="text"
                    value={config.company?.cin}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        company: { ...config.company, cin: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] font-mono focus:outline-none focus:border-[#581825]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#181614] mb-1">PAN</label>
                  <input
                    type="text"
                    value={config.company?.pan}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        company: { ...config.company, pan: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] font-mono focus:outline-none focus:border-[#581825]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-[#181614] mb-1">Support Phone</label>
                  <input
                    type="text"
                    value={config.company?.supportPhone}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        company: { ...config.company, supportPhone: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#181614] mb-1">Support Email</label>
                  <input
                    type="text"
                    value={config.company?.supportEmail}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        company: { ...config.company, supportEmail: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#181614] mb-1">Website</label>
                  <input
                    type="text"
                    value={config.company?.website}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        company: { ...config.company, website: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: WATERMARK STUDIO */}
          {activeTab === "watermark" && (
            <div className="bg-white rounded-2xl border border-[#EBE5DB] p-5 space-y-4 shadow-subtle text-xs">
              <div className="flex items-center justify-between border-b border-[#EBE5DB] pb-3">
                <div className="flex items-center gap-2">
                  <Move className="w-4 h-4 text-[#581825]" />
                  <h2 className="font-serif font-semibold text-sm text-[#181614]">
                    Section E: Watermark Placement &amp; Opacity
                  </h2>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <span className="text-xs text-[#736E67]">Active Watermark</span>
                  <input
                    type="checkbox"
                    checked={config.watermark.enabled}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        watermark: { ...config.watermark, enabled: e.target.checked },
                      })
                    }
                    className="w-4 h-4 rounded text-[#581825] focus:ring-[#581825]"
                  />
                </label>
              </div>

              {/* Watermark Opacity */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="font-medium text-[#181614]">
                    Watermark Opacity ({Math.round(config.watermark.opacity * 100)}%)
                  </span>
                  <span className="text-[11px] text-[#736E67]">
                    Approved Reference: 12% - 15% (Subtle &amp; Crisp)
                  </span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="45"
                  value={Math.round(config.watermark.opacity * 100)}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      watermark: { ...config.watermark, opacity: Number(e.target.value) / 100 },
                    })
                  }
                  className="w-full accent-[#581825] cursor-pointer"
                />
              </div>

              {/* Watermark Width */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="font-medium text-[#181614]">
                    Watermark Width ({config.watermark.widthPercent}%)
                  </span>
                  <span className="text-[11px] text-[#736E67]">
                    Proportion across A4 Canvas
                  </span>
                </div>
                <input
                  type="range"
                  min="35"
                  max="70"
                  value={config.watermark.widthPercent}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      watermark: { ...config.watermark, widthPercent: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-[#581825] cursor-pointer"
                />
              </div>

              {/* Presets & Slider */}
              <div className="space-y-2 bg-[#FAF6F0] p-3 rounded-xl border border-[#EBE5DB]">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="font-medium text-[#181614]">Vertical Placement Presets</span>
                  <span className="font-bold text-[#581825]">{currentTopPercent}%</span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(["top", "center", "lower"] as const).map((pos) => {
                    const target = pos === "top" ? 35 : pos === "lower" ? 65 : 50;
                    const isSelected = currentTopPercent === target;
                    return (
                      <button
                        key={pos}
                        type="button"
                        onClick={() =>
                          setConfig({
                            ...config,
                            watermark: {
                              ...config.watermark,
                              verticalPosition: pos,
                              topPercent: target,
                            },
                          })
                        }
                        className={`h-8 rounded-lg border text-xs font-semibold capitalize transition-all cursor-pointer ${
                          isSelected
                            ? "bg-[#581825] text-white border-[#581825] shadow-xs"
                            : "bg-white text-[#736E67] border-[#EBE5DB] hover:bg-[#FAF6F0]"
                        }`}
                      >
                        {pos === "top" ? "Higher (35%)" : pos === "lower" ? "Lower (65%)" : "Center (50%)"}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2">
                  <label className="block text-[11px] font-medium text-[#181614] mb-1">
                    Precision Vertical Slider ({currentTopPercent}%)
                  </label>
                  <input
                    type="range"
                    min="18"
                    max="82"
                    value={currentTopPercent}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        watermark: {
                          ...config.watermark,
                          verticalPosition: "custom",
                          topPercent: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full accent-[#581825] cursor-pointer"
                  />
                </div>

                <p className="text-[10px] text-[#581825] font-medium pt-1 border-t border-[#EBE5DB] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#C9A227] shrink-0" />
                  <span><strong>Live Drag:</strong> You can also click &amp; drag the logo directly on the A4 sheet on the right!</span>
                </p>
              </div>
            </div>
          )}

          {/* TAB 4: COLORS & STYLING */}
          {activeTab === "colors" && (
            <div className="bg-white rounded-2xl border border-[#EBE5DB] p-5 space-y-4 shadow-subtle text-xs">
              <div className="flex items-center gap-2 border-b border-[#EBE5DB] pb-3">
                <Palette className="w-4 h-4 text-[#581825]" />
                <h2 className="font-serif font-semibold text-sm text-[#181614]">
                  Visual Theme &amp; Color Palette
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-[#181614] mb-1">
                    Primary Brand Color (Deep Burgundy)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={config.theme?.primaryColor || "#581825"}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          theme: { ...config.theme, primaryColor: e.target.value },
                        })
                      }
                      className="w-9 h-9 p-0.5 rounded-lg border border-[#EBE5DB] cursor-pointer"
                    />
                    <input
                      type="text"
                      value={config.theme?.primaryColor || "#581825"}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          theme: { ...config.theme, primaryColor: e.target.value },
                        })
                      }
                      className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] font-mono text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-[#181614] mb-1">
                    Accent Color (Champagne Gold)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={config.theme?.accentGold || "#C9A227"}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          theme: { ...config.theme, accentGold: e.target.value },
                        })
                      }
                      className="w-9 h-9 p-0.5 rounded-lg border border-[#EBE5DB] cursor-pointer"
                    />
                    <input
                      type="text"
                      value={config.theme?.accentGold || "#C9A227"}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          theme: { ...config.theme, accentGold: e.target.value },
                        })
                      }
                      className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] font-mono text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-[#181614] mb-1">
                    Card Header Background (Soft Mauve)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={config.theme?.cardHeaderBg || "#F5EAE6"}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          theme: { ...config.theme, cardHeaderBg: e.target.value },
                        })
                      }
                      className="w-9 h-9 p-0.5 rounded-lg border border-[#EBE5DB] cursor-pointer"
                    />
                    <input
                      type="text"
                      value={config.theme?.cardHeaderBg || "#F5EAE6"}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          theme: { ...config.theme, cardHeaderBg: e.target.value },
                        })
                      }
                      className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] font-mono text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-[#181614] mb-1">
                    Table Header Color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={config.theme?.tableHeaderBg || "#581825"}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          theme: { ...config.theme, tableHeaderBg: e.target.value },
                        })
                      }
                      className="w-9 h-9 p-0.5 rounded-lg border border-[#EBE5DB] cursor-pointer"
                    />
                    <input
                      type="text"
                      value={config.theme?.tableHeaderBg || "#581825"}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          theme: { ...config.theme, tableHeaderBg: e.target.value },
                        })
                      }
                      className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] font-mono text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: DIGITAL SIGNATURE */}
          {activeTab === "signature" && (
            <div className="bg-white rounded-2xl border border-[#EBE5DB] p-5 space-y-4 shadow-subtle text-xs">
              <div className="flex items-center justify-between border-b border-[#EBE5DB] pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#581825]" />
                  <h2 className="font-serif font-semibold text-sm text-[#181614]">
                    Section H: Authorized Signatory &amp; Stamp
                  </h2>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <span className="text-xs text-[#736E67]">Enable on Bills</span>
                  <input
                    type="checkbox"
                    checked={config.signature.enabled}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        signature: { ...config.signature, enabled: e.target.checked },
                      })
                    }
                    className="w-4 h-4 rounded text-[#581825] focus:ring-[#581825]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#181614] mb-1">Signatory Full Name</label>
                  <input
                    type="text"
                    value={config.signature.signatoryName}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        signature: { ...config.signature, signatoryName: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#181614] mb-1">Signatory Designation</label>
                  <input
                    type="text"
                    value={config.signature.designation}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        signature: { ...config.signature, designation: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#181614] mb-1">Entity Header</label>
                <input
                  type="text"
                  value={config.signature.forEntityText || "For VIOLA AUDIO PRIVATE LIMITED"}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      signature: { ...config.signature, forEntityText: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#181614] mb-1">Signature Verification Status Text</label>
                <input
                  type="text"
                  value={config.signature.signedDateText || "Digitally Signed"}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      signature: { ...config.signature, signedDateText: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#181614] mb-1">Custom Signature Image URL (Optional)</label>
                <input
                  type="text"
                  value={config.signature.signatureImageUrl || ""}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      signature: { ...config.signature, signatureImageUrl: e.target.value },
                    })
                  }
                  placeholder="https://... (Leave blank to use digital verification seal)"
                  className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                />
              </div>
            </div>
          )}

          {/* TAB 6: BANK & FOOTER */}
          {activeTab === "banking" && (
            <div className="bg-white rounded-2xl border border-[#EBE5DB] p-5 space-y-4 shadow-subtle text-xs">
              <div className="flex items-center justify-between border-b border-[#EBE5DB] pb-3">
                <div className="flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-[#581825]" />
                  <h2 className="font-serif font-semibold text-sm text-[#181614]">
                    Section H (Bottom): Bank Details &amp; Warranty Conditions
                  </h2>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <span className="text-xs text-[#736E67]">Show Bank Footer Bar</span>
                  <input
                    type="checkbox"
                    checked={config.bankDetails.showBottomBar}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        bankDetails: { ...config.bankDetails, showBottomBar: e.target.checked },
                      })
                    }
                    className="w-4 h-4 rounded text-[#581825] focus:ring-[#581825]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#181614] mb-1">Bank Name</label>
                  <input
                    type="text"
                    value={config.bankDetails.bankName}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        bankDetails: { ...config.bankDetails, bankName: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#181614] mb-1">Account Number</label>
                  <input
                    type="text"
                    value={config.bankDetails.accountNo}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        bankDetails: { ...config.bankDetails, accountNo: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] font-mono focus:outline-none focus:border-[#581825]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#181614] mb-1">IFSC Code</label>
                <input
                  type="text"
                  value={config.bankDetails.ifsc}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      bankDetails: { ...config.bankDetails, ifsc: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] font-mono focus:outline-none focus:border-[#581825]"
                />
              </div>

              <div className="pt-2 border-t border-[#EBE5DB] space-y-3">
                <div>
                  <label className="block font-medium text-[#181614] mb-1">Terms Bullet 1 (Statutory Declaration)</label>
                  <textarea
                    rows={2}
                    value={config.declaration?.bullet1}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        declaration: { ...config.declaration, bullet1: e.target.value },
                      })
                    }
                    className="w-full p-2.5 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] text-xs focus:outline-none focus:border-[#581825]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#181614] mb-1">Terms Bullet 2 (Warranty Information)</label>
                  <textarea
                    rows={2}
                    value={config.declaration?.bullet2}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        declaration: { ...config.declaration, bullet2: e.target.value },
                      })
                    }
                    className="w-full p-2.5 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] text-xs focus:outline-none focus:border-[#581825]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: VERSION HISTORY & ROLLBACK */}
          {activeTab === "versions" && (
            <div className="bg-white rounded-2xl border border-[#EBE5DB] p-5 space-y-4 shadow-subtle text-xs">
              <div className="flex items-center gap-2 border-b border-[#EBE5DB] pb-3">
                <History className="w-4 h-4 text-[#581825]" />
                <h2 className="font-serif font-semibold text-sm text-[#181614]">
                  Template Version History &amp; 1-Click Rollback
                </h2>
              </div>

              {versions.length === 0 ? (
                <div className="text-center py-8 text-[#9CA3AF]">
                  <p>No previous versions recorded yet.</p>
                  <p className="text-[11px] mt-1">Each time you click &quot;Save &amp; Publish&quot;, a new version snapshot is automatically preserved here.</p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
                  {versions.map((ver) => (
                    <div
                      key={ver.id}
                      className="p-3 rounded-xl border border-[#EBE5DB] bg-[#FAF8F5] flex items-center justify-between gap-3 hover:border-[#581825]/40 transition-colors"
                    >
                      <div>
                        <div className="font-bold text-[#111111] text-xs flex items-center gap-2">
                          <span>{ver.name}</span>
                          <span className="text-[9px] px-2 py-0.2 bg-[#581825]/10 text-[#581825] rounded-full font-mono">
                            v{ver.version}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#6B7280] mt-0.5">
                          Saved on {new Date(ver.savedAt).toLocaleString("en-IN")} by {ver.adminName}
                        </div>
                        <div className="text-[10.5px] text-[#4B5563] mt-1 font-medium">
                          {ver.summary}
                        </div>
                      </div>

                      <button
                        onClick={() => handleRestoreVersion(ver)}
                        className="h-8 px-3.5 rounded-full border border-[#581825] text-[#581825] hover:bg-[#581825] hover:text-white transition-all text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        Restore
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>

        {/* Right Column: Live Interactive A4 Bill Preview (6 cols) */}
        <div className="lg:col-span-6 sticky top-20 space-y-3">
          {/* Top Live Preview Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-3.5 py-2.5 rounded-2xl border border-[#EBE5DB] shadow-xs">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#181614] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#C9A227]" />
                <span>Live A4 Preview</span>
              </span>

              {/* Intra vs Inter-State Test Scenario Switcher */}
              <div className="flex items-center bg-[#F3F4F6] p-0.5 rounded-lg text-[10px] font-medium ml-2">
                <button
                  type="button"
                  onClick={() => setTestScenario("intra")}
                  className={`px-2 py-0.5 rounded-md transition-colors ${
                    testScenario === "intra" ? "bg-[#581825] text-white font-bold" : "text-[#4B5563] hover:text-[#111111]"
                  }`}
                  title="Test Intra-State: 9% CGST + 9% SGST (Maharashtra)"
                >
                  Intra-State (CGST+SGST)
                </button>
                <button
                  type="button"
                  onClick={() => setTestScenario("inter")}
                  className={`px-2 py-0.5 rounded-md transition-colors ${
                    testScenario === "inter" ? "bg-[#581825] text-white font-bold" : "text-[#4B5563] hover:text-[#111111]"
                  }`}
                  title="Test Inter-State: 18% IGST (Karnataka)"
                >
                  Inter-State (IGST)
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrintTest}
                className="text-xs text-[#581825] font-semibold hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Test Page</span>
              </button>

              <Link
                href="/api/orders/53348/invoice"
                target="_blank"
                className="text-xs text-[#4B5563] hover:text-[#111111] font-semibold inline-flex items-center gap-1"
                title="Open raw printable A4 HTML view in new tab"
              >
                <Eye className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Interactive Scaled A4 Preview Sheet Container */}
          <div className="bg-[#EEF0F3] p-2 sm:p-4 rounded-2xl border border-[#D1D5DB] shadow-lg flex justify-center max-h-[86vh] overflow-y-auto">
            <ViolaTaxInvoice
              order={sampleOrder}
              config={config}
              isInteractive={true}
              onWatermarkDrag={handleWatermarkDrag}
              isDraggingWatermark={isDraggingWatermark}
            />
          </div>
        </div>

      </div>
    </div>
  );
}
