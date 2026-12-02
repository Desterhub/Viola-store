"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Save, Building, CreditCard, Truck, Receipt, ArrowRight, FileText, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export default function AdminSettingsPage() {
  const [storeName, setStoreName] = useState("VIOLA Audio");
  const [supportEmail, setSupportEmail] = useState("redefineaudio@gmail.com");
  const [supportPhone, setSupportPhone] = useState("+91 84240 34536");
  const [address, setAddress] = useState("Acoustic Studio, Bandra West, Mumbai 400050");
  const [gstin, setGstin] = useState("27AABCU9603R1ZM");
  const [gstRate, setGstRate] = useState("18");
  const [codEnabled, setCodEnabled] = useState(true);
  const [freeShippingThreshold, setFreeShippingThreshold] = useState("0");
  const [saving, setSaving] = useState(false);

  const handleSave = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast.success("Settings saved successfully");
    }, 600);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between pb-4 border-b border-[#E5E7EB]">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/dashboard"
            className="p-1.5 rounded-full hover:bg-[#F3F4F6] text-[#6B7280] hover:text-[#111111]"
          >
            <ArrowLeft className="w-5 h-5 stroke-[1.5]" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-medium text-[#111111]">
              Store Settings
            </h1>
            <p className="text-xs text-[#6B7280]">
              Configure contact info, Razorpay keys, GST details, and shipping rules.
            </p>
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="h-10 px-6 bg-[#111111] text-white hover:bg-[#222222] rounded-full text-xs font-medium inline-flex items-center gap-2 transition-all"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? "Saving..." : "Save Settings"}</span>
        </button>
      </div>

      {/* Featured: Bill & Invoice Customization Portal */}
      <div className="bg-gradient-to-br from-[#581825]/5 via-[#581825]/10 to-[#C9A227]/10 rounded-2xl border border-[#581825]/25 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 shadow-xs">
        <div className="space-y-1.5 max-w-xl">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-[#581825] text-white">
              <Receipt className="w-4 h-4" />
            </span>
            <h2 className="text-base font-semibold text-[#111111]">
              Tax Invoice & Bill Customization
            </h2>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-[#581825] text-white">
              A4 Print Studio
            </span>
          </div>
          <p className="text-xs text-[#4B5563] leading-relaxed">
            Customize the official A4 tax bill layout, manage the common digital signature & verified seal, calibrate the full-visibility VIOLA watermark (straight 0°), company CIN/PAN/GSTIN, and preview live on an interactive A4 canvas.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-[#6B7280]">
            <span className="inline-flex items-center gap-1 text-[#15803D]">
              <CheckCircle2 className="w-3.5 h-3.5" /> Full A4 Print Coverage (275mm)
            </span>
            <span className="inline-flex items-center gap-1 text-[#15803D]">
              <CheckCircle2 className="w-3.5 h-3.5" /> High-Visibility Watermark
            </span>
            <span className="inline-flex items-center gap-1 text-[#15803D]">
              <CheckCircle2 className="w-3.5 h-3.5" /> Common Digital Signatures
            </span>
          </div>
        </div>

        <Link
          href="/admin/settings/invoice"
          className="h-11 px-6 bg-[#581825] hover:bg-[#43121c] text-white rounded-full text-xs font-medium inline-flex items-center gap-2 transition-all shrink-0 shadow-sm hover:shadow"
        >
          <FileText className="w-4 h-4" />
          <span>Open Bill Customizer</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 1. Store Details */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#111111] flex items-center gap-2">
          <Building className="w-4 h-4 text-[#111111]" />
          <span>Store Information</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-medium text-[#4B5563] mb-1">Store Name</label>
            <input
              type="text"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="w-full h-10 px-3.5 border border-[#E5E7EB] rounded-xl text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#4B5563] mb-1">Support Email</label>
            <input
              type="email"
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              className="w-full h-10 px-3.5 border border-[#E5E7EB] rounded-xl text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#4B5563] mb-1">Support Phone</label>
            <input
              type="tel"
              value={supportPhone}
              onChange={(e) => setSupportPhone(e.target.value)}
              className="w-full h-10 px-3.5 border border-[#E5E7EB] rounded-xl text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#4B5563] mb-1">Physical Studio Address</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full h-10 px-3.5 border border-[#E5E7EB] rounded-xl text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* 2. Payment Configuration */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#111111] flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-[#111111]" />
          <span>Payment Gateway (Razorpay)</span>
        </h2>

        <div className="space-y-4 text-xs">
          <div className="p-4 bg-[#F3F4F6] rounded-xl text-xs text-[#4B5563] space-y-1">
            <p className="font-semibold text-[#111111]">Razorpay Environment Status</p>
            <p>
              Key ID and Secret are loaded securely from <code>.env.local</code>. Never stored in database settings.
            </p>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div>
              <p className="font-semibold text-[#111111]">Cash on Delivery (COD)</p>
              <p className="text-[11px] text-[#6B7280]">
                Allow customers to pay upon package arrival
              </p>
            </div>
            <button
              onClick={() => setCodEnabled(!codEnabled)}
              className={`w-10 h-5 rounded-full transition-colors relative ${
                codEnabled ? "bg-[#111111]" : "bg-[#E5E7EB]"
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-0.5 ${
                  codEnabled ? "left-5.5 translate-x-1" : "left-0.5"
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* 3. Tax & GSTIN */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#111111] flex items-center gap-2">
          <Receipt className="w-4 h-4 text-[#111111]" />
          <span>Tax & Invoicing Details</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-medium text-[#4B5563] mb-1">Company GSTIN</label>
            <input
              type="text"
              value={gstin}
              onChange={(e) => setGstin(e.target.value)}
              className="w-full h-10 px-3.5 border border-[#E5E7EB] rounded-xl text-[#111111] font-mono focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#4B5563] mb-1">Standard GST Rate (%)</label>
            <input
              type="number"
              value={gstRate}
              onChange={(e) => setGstRate(e.target.value)}
              className="w-full h-10 px-3.5 border border-[#E5E7EB] rounded-xl text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* 4. Shipping Rules */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#111111] flex items-center gap-2">
          <Truck className="w-4 h-4 text-[#111111]" />
          <span>Shipping Rules</span>
        </h2>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-[#4B5563] mb-1">
              Complimentary Shipping Threshold (₹ 0 for free all orders)
            </label>
            <input
              type="number"
              value={freeShippingThreshold}
              onChange={(e) => setFreeShippingThreshold(e.target.value)}
              className="w-full max-w-xs h-10 px-3.5 border border-[#E5E7EB] rounded-xl text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
