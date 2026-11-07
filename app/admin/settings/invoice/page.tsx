"use client";

import React, { useState, useEffect, useRef } from "react";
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
  GripVertical,
} from "lucide-react";
import { DEFAULT_INVOICE_CONFIG, InvoiceCustomizationConfig } from "@/lib/constants/invoiceConfig";
import { InvoicePreviewModal } from "@/components/invoice/InvoicePreviewModal";
import { formatINR, numberToWordsINR } from "@/lib/utils/currency";
import { WATERMARK_CONFIG } from "@/lib/constants/watermark";
import { toast } from "sonner";

export default function AdminInvoiceSettingsPage() {
  const [config, setConfig] = useState<InvoiceCustomizationConfig>(DEFAULT_INVOICE_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // 1. Initial load from localStorage for instantaneous response
    try {
      const cached = localStorage.getItem("viola_invoice_config");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === "object") {
          setConfig((prev) => ({
            ...prev,
            ...parsed,
            company: { ...prev.company, ...(parsed.company || {}) },
            watermark: { ...prev.watermark, ...(parsed.watermark || {}) },
            signature: { ...prev.signature, ...(parsed.signature || {}) },
            bankDetails: { ...prev.bankDetails, ...(parsed.bankDetails || {}) },
          }));
        }
      }
    } catch {}

    // 2. Fetch server-persisted settings
    async function fetchSettings() {
      try {
        const res = await fetch("/api/admin/settings/invoice");
        if (res.ok) {
          const json = await res.json();
          if (json.config) {
            setConfig(json.config);
            try {
              localStorage.setItem("viola_invoice_config", JSON.stringify(json.config));
            } catch {}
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
      // 1. Instantly store to localStorage as safe local cache
      try {
        localStorage.setItem("viola_invoice_config", JSON.stringify(config));
      } catch {}

      // 2. Persist to Supabase database
      const res = await fetch("/api/admin/settings/invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });

      const responseData = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(responseData.error || "Failed to save settings to database");
      }

      if (responseData.config) {
        setConfig(responseData.config);
        try {
          localStorage.setItem("viola_invoice_config", JSON.stringify(responseData.config));
        } catch {}
      }

      toast.success("Invoice settings & digital signature updated successfully!");
    } catch (err: any) {
      console.error("Save settings error:", err);
      toast.error(err.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setConfig(DEFAULT_INVOICE_CONFIG);
    try {
      localStorage.setItem("viola_invoice_config", JSON.stringify(DEFAULT_INVOICE_CONFIG));
    } catch {}
    toast.info("Reset to default configuration");
  };

  // Sample order for real-time live A4 preview
  const sampleOrder = {
    order_number: 53348,
    placed_at: new Date().toISOString(),
    payment_method: "RAZORPAY",
    payment_status: "PAID",
    total: 125000,
    shipping_address: {
      name: "Harsh Shah",
      phone: "9867000323",
      line1: "A-12, Tej Kiran Society, Ram Mandir road, Vile Parle (East)",
      line2: "Near Gawade Hospital",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "400057",
    },
    order_items: [
      {
        id: "item-1",
        name_snapshot: "PM7000N Integrated Amplifier",
        sku_snapshot: "SKU-prod-mar",
        qty: 1,
        unit_price: 125000,
      },
    ],
  };

  const previewSheetRef = useRef<HTMLDivElement>(null);
  const [isDraggingWatermark, setIsDraggingWatermark] = useState(false);

  const watermarkOpacity = config.watermark.enabled ? config.watermark.opacity : 0;
  const watermarkWidth = config.watermark.widthPercent || 54;
  
  const currentTopPercent =
    config.watermark.topPercent !== undefined && config.watermark.topPercent !== null
      ? config.watermark.topPercent
      : config.watermark.verticalPosition === "top"
      ? 35
      : config.watermark.verticalPosition === "lower"
      ? 65
      : 50;

  const updateWatermarkPositionFromY = (clientY: number) => {
    if (!previewSheetRef.current) return;
    const rect = previewSheetRef.current.getBoundingClientRect();
    const relativeY = clientY - rect.top;
    let percent = Math.round((relativeY / rect.height) * 100);
    percent = Math.max(18, Math.min(82, percent)); // clamp to visible A4 area

    let label: "top" | "center" | "lower" | "custom" = "custom";
    if (percent === 35) label = "top";
    else if (percent === 50) label = "center";
    else if (percent === 65) label = "lower";

    setConfig((prev) => ({
      ...prev,
      watermark: {
        ...prev.watermark,
        verticalPosition: label,
        topPercent: percent,
      },
    }));
  };

  const handleMouseDownWatermark = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDraggingWatermark(true);

    const onMouseMove = (moveEvent: MouseEvent) => {
      updateWatermarkPositionFromY(moveEvent.clientY);
    };

    const onMouseUp = () => {
      setIsDraggingWatermark(false);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  const handleTouchMoveWatermark = (e: React.TouchEvent) => {
    if (e.touches && e.touches[0]) {
      updateWatermarkPositionFromY(e.touches[0].clientY);
    }
  };

  const totalAmount = sampleOrder.total;
  const taxableVal = Math.round((totalAmount * 100) / 118);
  const taxAmt = totalAmount - taxableVal;
  const cgstVal = Math.round(taxAmt / 2);
  const sgstVal = taxAmt - cgstVal;
  const wordsText = numberToWordsINR(totalAmount);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#EBE5DB] gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/settings"
            className="p-2 rounded-full hover:bg-[#FAF6F0] text-[#736E67] hover:text-[#181614] transition-colors"
          >
            <ArrowLeft className="w-5 h-5 stroke-[1.5]" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-serif text-[#181614]">
              Bill &amp; Invoice Customization Portal
            </h1>
            <p className="text-xs text-[#736E67]">
              Configure digital signature, watermark visibility, company address, and layout for all customer bills.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleReset}
            className="h-9 px-4 rounded-full border border-[#EBE5DB] text-xs font-medium text-[#736E67] hover:bg-[#FAF6F0] transition-colors"
          >
            Reset Defaults
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="h-9 px-6 bg-[#581825] text-white hover:bg-[#46121C] rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Form Controls (7 cols) */}
        <div className="lg:col-span-6 space-y-5">
          
          {/* 1. Digital Signature Management */}
          <div className="bg-white rounded-2xl border border-[#EBE5DB] p-5 sm:p-6 space-y-4 shadow-subtle">
            <div className="flex items-center justify-between border-b border-[#EBE5DB] pb-3">
              <div className="flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-[#581825]" />
                <h2 className="font-serif font-semibold text-sm text-[#181614]">
                  Digital Signature &amp; Stamp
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

            <div className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#181614] mb-1">
                    Signatory Full Name
                  </label>
                  <input
                    type="text"
                    value={config.signature.signatoryName}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        signature: { ...config.signature, signatoryName: e.target.value },
                      })
                    }
                    placeholder="e.g. Harsh Shah"
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#181614] mb-1">
                    Signatory Designation
                  </label>
                  <input
                    type="text"
                    value={config.signature.designation}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        signature: { ...config.signature, designation: e.target.value },
                      })
                    }
                    placeholder="e.g. Authorised Signatory / Director"
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#181614] mb-1">
                  Signature Verification Text
                </label>
                <input
                  type="text"
                  value={config.signature.signedDateText || "Digitally Signed"}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      signature: { ...config.signature, signedDateText: e.target.value },
                    })
                  }
                  placeholder="e.g. Digitally Verified & Signed"
                  className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#181614] mb-1">
                  Custom Signature Image URL (Optional)
                </label>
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
          </div>

          {/* 2. Watermark Visibility & Placement */}
          <div className="bg-white rounded-2xl border border-[#EBE5DB] p-5 sm:p-6 space-y-4 shadow-subtle">
            <div className="flex items-center justify-between border-b border-[#EBE5DB] pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#581825]" />
                <h2 className="font-serif font-semibold text-sm text-[#181614]">
                  Watermark Placement &amp; Color Visibility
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

            <div className="space-y-4 text-xs">
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="font-medium text-[#181614]">
                    Watermark Opacity ({Math.round(config.watermark.opacity * 100)}%)
                  </span>
                  <span className="text-[11px] text-[#736E67]">
                    Recommended: 30% - 40% for clear logo visibility
                  </span>
                </div>
                <input
                  type="range"
                  min="15"
                  max="55"
                  value={Math.round(config.watermark.opacity * 100)}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      watermark: { ...config.watermark, opacity: Number(e.target.value) / 100 },
                    })
                  }
                  className="w-full accent-[#581825]"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="font-medium text-[#181614]">
                    Watermark Width ({config.watermark.widthPercent}%)
                  </span>
                  <span className="text-[11px] text-[#736E67]">
                    Proportionate across A4 paper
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
                  className="w-full accent-[#581825]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block font-medium text-[#181614]">
                    Vertical Placement on Page
                  </label>
                  <span className="text-[11px] font-bold text-[#581825]">
                    {currentTopPercent}% (
                    {config.watermark.verticalPosition === "top"
                      ? "Higher"
                      : config.watermark.verticalPosition === "lower"
                      ? "Lower"
                      : config.watermark.verticalPosition === "center"
                      ? "Center"
                      : "Custom"}
                    )
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 mb-3">
                  {(["top", "center", "lower"] as const).map((pos) => {
                    const targetPercent = pos === "top" ? 35 : pos === "lower" ? 65 : 50;
                    const isSelected =
                      config.watermark.verticalPosition === pos ||
                      (config.watermark.verticalPosition !== "custom" && currentTopPercent === targetPercent);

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
                              topPercent: targetPercent,
                            },
                          })
                        }
                        className={`h-8 rounded-lg border text-xs font-semibold capitalize transition-all cursor-pointer ${
                          isSelected
                            ? "bg-[#581825] text-white border-[#581825] shadow-xs"
                            : "bg-[#FAF6F0] text-[#736E67] border-[#EBE5DB] hover:bg-white"
                        }`}
                      >
                        {pos === "top" ? "Higher" : pos === "lower" ? "Lower" : "Center"}
                      </button>
                    );
                  })}
                </div>

                {/* Precision Slider & Interactive Drag Information */}
                <div className="space-y-2 bg-[#FAF6F0] p-3 rounded-xl border border-[#EBE5DB]">
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="text-[#181614] font-medium flex items-center gap-1.5">
                      <Move className="w-3.5 h-3.5 text-[#581825]" />
                      <span>Drag &amp; Position Slider</span>
                    </span>
                    <span className="font-mono font-bold text-[#581825]">{currentTopPercent}%</span>
                  </div>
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
                  <div className="flex justify-between text-[9.5px] text-[#736E67] font-medium pt-0.5">
                    <span>Top (18%)</span>
                    <span className={currentTopPercent === 35 ? "text-[#581825] font-bold" : ""}>Higher (35%)</span>
                    <span className={currentTopPercent === 50 ? "text-[#581825] font-bold" : ""}>Center (50%)</span>
                    <span className={currentTopPercent === 65 ? "text-[#581825] font-bold" : ""}>Lower (65%)</span>
                    <span>Bottom (82%)</span>
                  </div>
                  <p className="text-[10.5px] text-[#581825] pt-1.5 border-t border-[#EBE5DB] flex items-center gap-1.5 font-medium">
                    <Sparkles className="w-3.5 h-3.5 text-[#C9A227] shrink-0" />
                    <span><strong>Live Drag on Bill:</strong> Click &amp; drag the logo directly on the A4 sheet on the right to place it anywhere!</span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Company & Tax Details */}
          <div className="bg-white rounded-2xl border border-[#EBE5DB] p-5 sm:p-6 space-y-4 shadow-subtle">
            <div className="flex items-center gap-2 border-b border-[#EBE5DB] pb-3">
              <Building className="w-4 h-4 text-[#581825]" />
              <h2 className="font-serif font-semibold text-sm text-[#181614]">
                Company Header &amp; Registered Info
              </h2>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#181614] mb-1">Company Legal Entity</label>
                  <input
                    type="text"
                    value={config.company.legalEntity}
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
                  <label className="block font-medium text-[#181614] mb-1">Company GSTIN</label>
                  <input
                    type="text"
                    value={config.company.gstin}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        company: { ...config.company, gstin: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] font-mono focus:outline-none focus:border-[#581825]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#181614] mb-1">Registered Studio Address</label>
                <input
                  type="text"
                  value={config.company.studioAddress}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      company: { ...config.company, studioAddress: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-[#181614] mb-1">City, State &amp; PIN</label>
                  <input
                    type="text"
                    value={config.company.cityStatePin}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        company: { ...config.company, cityStatePin: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#181614] mb-1">CIN</label>
                  <input
                    type="text"
                    value={config.company.cin}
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
                  <label className="block font-medium text-[#181614] mb-1">State Code</label>
                  <input
                    type="text"
                    value={config.company.stateCode}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        company: { ...config.company, stateCode: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#581825]"
                  />
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Live Interactive A4 Bill Preview (6 cols) */}
        <div className="lg:col-span-6 sticky top-20 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#181614] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#C9A227]" />
              <span>Real-Time Live A4 Print Preview</span>
            </span>
            <Link
              href="/api/orders/53348/invoice"
              target="_blank"
              className="text-xs text-[#581825] font-semibold hover:underline inline-flex items-center gap-1"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Open Print View</span>
            </Link>
          </div>

          {/* Interactive Scaled A4 Preview Frame */}
          <div className="bg-[#EEF0F3] p-3 sm:p-5 rounded-2xl border border-[#D1D5DB] shadow-lg overflow-hidden flex justify-center">
            
            {/* A4 Sheet (Scaled preview) with drag reference */}
            <div
              ref={previewSheetRef}
              className="bg-white rounded-lg p-5 border-2 border-[#111111] shadow-md relative overflow-hidden w-full max-w-[500px] min-h-[640px] flex flex-col justify-between text-[9px] text-[#111111]"
            >
              {/* Interactive Horizontal Center Guideline while dragging */}
              {isDraggingWatermark && (
                <div
                  className="absolute left-0 right-0 h-0 border-b border-dashed border-[#581825] z-30 pointer-events-none"
                  style={{ top: `${currentTopPercent}%` }}
                />
              )}

              {/* INTERACTIVE DRAGGABLE WATERMARK LAYER in Preview */}
              <div
                onMouseDown={handleMouseDownWatermark}
                onTouchStart={() => setIsDraggingWatermark(true)}
                onTouchMove={handleTouchMoveWatermark}
                onTouchEnd={() => setIsDraggingWatermark(false)}
                className={`absolute left-1/2 select-none z-5 flex flex-col items-center justify-center transition-shadow group pointer-events-auto ${
                  isDraggingWatermark ? "cursor-grabbing" : "cursor-grab"
                }`}
                style={{
                  top: `${currentTopPercent}%`,
                  transform: "translate(-50%, -50%) rotate(0deg)",
                  width: `${watermarkWidth}%`,
                }}
                title="Click and drag anywhere on this logo to reposition it on the bill"
              >
                {/* Floating Drag Handle Badge */}
                <div
                  className={`absolute -top-7 px-2.5 py-1 rounded-full text-[9px] font-bold tracking-wide shadow-md flex items-center gap-1.5 transition-all select-none whitespace-nowrap z-30 pointer-events-auto ${
                    isDraggingWatermark
                      ? "bg-[#581825] text-white scale-105 opacity-100"
                      : "bg-white text-[#581825] border border-[#581825]/40 opacity-90 group-hover:opacity-100 hover:opacity-100"
                  }`}
                >
                  <Move className="w-3 h-3" />
                  <span>Drag Watermark • {currentTopPercent}%</span>
                </div>

                {/* Watermark Logo Image with Hover/Drag Boundary Outline */}
                <div
                  className={`w-full p-1.5 rounded-lg transition-all ${
                    isDraggingWatermark
                      ? "ring-2 ring-dashed ring-[#581825] bg-[#581825]/5"
                      : "group-hover:ring-1 group-hover:ring-dashed group-hover:ring-[#581825]/50"
                  }`}
                  style={{ opacity: watermarkOpacity }}
                >
                  <img
                    src={WATERMARK_CONFIG.dataUri}
                    alt="Watermark"
                    className="w-full h-auto block select-none pointer-events-none"
                    draggable={false}
                  />
                </div>
              </div>

              {/* Top Details (Display layer with pointer-events-none so watermark underneath can be dragged) */}
              <div className="relative z-10 space-y-2 pointer-events-none select-none">
                {/* Header */}
                <div className="border border-[#111111] rounded-t p-2.5 bg-[#FAF9F6]/85 flex justify-between items-center">
                  <div>
                    <div className="font-serif text-lg font-medium text-[#C9A227] tracking-[0.2em] leading-none">
                      {config.company.companyName}
                    </div>
                    <div className="text-[7.5px] text-[#6B7280] uppercase tracking-wider mt-0.5">
                      {config.company.tagline}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-bold uppercase text-[#111111]">TAX INVOICE</div>
                    <div className="text-[7.5px] text-[#15803D] font-bold uppercase">Original for Recipient</div>
                  </div>
                </div>

                {/* Seller Info */}
                <div className="border-x border-b border-[#111111] p-2 bg-white/75 text-[8px] grid grid-cols-2 gap-1 text-[#4B5563]">
                  <div>
                    <strong className="text-[#111111]">{config.company.legalEntity}</strong><br />
                    {config.company.studioAddress}, {config.company.cityStatePin}<br />
                    CIN: {config.company.cin}
                  </div>
                  <div className="text-right">
                    <strong className="text-[#111111]">GSTIN: {config.company.gstin}</strong><br />
                    State: {config.company.state} ({config.company.stateCode})
                  </div>
                </div>

                {/* Meta Grid */}
                <div className="border-x border-b border-[#111111] p-2 bg-white/65 grid grid-cols-2 gap-2 text-[8px]">
                  <div>
                    <div className="text-[7.5px] font-bold text-[#6B7280] uppercase">Billed &amp; Shipped To:</div>
                    <strong className="text-[#111111]">Harsh Shah</strong><br />
                    A-12, Tej Kiran Society, Vile Parle (East)<br />
                    Mumbai, Maharashtra – 400057
                  </div>
                  <div className="text-right">
                    <div>Invoice No: <strong>VLA-53348</strong></div>
                    <div>Date: <strong>06 Nov 2026</strong></div>
                    <div>Status: <strong className="text-[#15803D]">PAID</strong></div>
                  </div>
                </div>

                {/* Items Table */}
                <div className="border-x border-b border-[#111111] overflow-hidden bg-transparent">
                  <table className="w-full text-left text-[8px] bg-transparent">
                    <thead>
                      <tr className="bg-[#111111] text-white text-[7.5px] uppercase">
                        <th className="p-1 text-center w-5">#</th>
                        <th className="p-1">Description</th>
                        <th className="p-1 text-center">HSN</th>
                        <th className="p-1 text-center">Qty</th>
                        <th className="p-1 text-right">Taxable</th>
                        <th className="p-1 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="bg-transparent">
                      <tr className="border-b border-[#E5E7EB]">
                        <td className="p-1 text-center text-[#6B7280]">1</td>
                        <td className="p-1 font-semibold text-[#111111]">PM7000N Integrated Amplifier</td>
                        <td className="p-1 text-center font-mono">8518</td>
                        <td className="p-1 text-center font-bold">1</td>
                        <td className="p-1 text-right">{formatINR(taxableVal)}</td>
                        <td className="p-1 text-right font-bold">{formatINR(totalAmount)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Totals */}
                <div className="border-x border-b border-[#111111] p-2 bg-[#FAF9F6]/85 flex justify-between items-center text-[8.5px]">
                  <div className="text-[#6B7280] text-[8px]">
                    GST Included (18%): {formatINR(taxAmt)}<br />
                    Words: <span className="text-[#111111] font-semibold">{wordsText}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[#6B7280]">Grand Total: </span>
                    <strong className="text-xs text-[#111111]">{formatINR(totalAmount)}</strong>
                  </div>
                </div>
              </div>

              {/* Bottom Signature Section */}
              <div className="relative z-10 border-x border-b border-[#111111] rounded-b p-2 bg-white/90 flex justify-between items-end text-[7.5px] mt-4 pointer-events-none select-none">
                <div className="text-[#6B7280]">
                  1. {config.declarationText.slice(0, 50)}...<br />
                  2. 1-Year Official Brand Warranty.
                </div>

                <div className="text-right">
                  <div className="font-bold text-[#111111]">For {config.company.legalEntity}</div>
                  
                  {config.signature.enabled && (
                    <div className="border border-dashed border-[#15803D] bg-[#F0FDF4]/90 px-2 py-1 rounded my-1 inline-block text-center">
                      {config.signature.signatureImageUrl ? (
                        <img src={config.signature.signatureImageUrl} alt="" className="h-6 object-contain" />
                      ) : (
                        <>
                          <div className="text-[7.5px] text-[#15803D] font-bold">✔ {config.signature.signedDateText || "Digitally Signed"}</div>
                          <div className="text-[7.5px] font-semibold text-[#111111]">{config.signature.signatoryName}</div>
                          <div className="text-[6.5px] text-[#6B7280]">{config.signature.designation}</div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

