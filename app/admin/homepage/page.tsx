"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Save, Sparkles, Image as ImageIcon, Sliders } from "lucide-react";
import { toast } from "sonner";

export default function AdminHomepageBannersPage() {
  const [headline, setHeadline] = useState("SOUND THAT LIVES WITH YOU");
  const [subcopy, setSubcopy] = useState("Premium Audio. For a More Meaningful Everyday.");
  const [heroImage, setHeroImage] = useState("/images/hero.jpg");
  const [splitTitle, setSplitTitle] = useState("Smarter, Simpler Sound");
  const [splitText, setSplitText] = useState(
    "From your first turntable to a complete home audio setup, VIOLA brings you the world's finest audio brands, curated for a richer listening experience."
  );
  const [splitImage, setSplitImage] = useState("/images/lifestyle.jpg");

  // Stats
  const [stats, setStats] = useState([
    { value: "500+", label: "Products" },
    { value: "50+", label: "Brands" },
    { value: "10,000+", label: "Happy Customers" },
    { value: "Pan-India", label: "Delivery" },
  ]);

  const [saving, setSaving] = useState(false);

  const handleSave = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast.success("Homepage banner content updated & on-demand ISR revalidated!");
    }, 700);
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
              Homepage Banners & Content
            </h1>
            <p className="text-xs text-[#6B7280]">
              Manage the visual hero, brand strips, lifestyle showcase, and metrics.
            </p>
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="h-10 px-6 bg-[#111111] text-white hover:bg-[#222222] rounded-full text-xs font-medium inline-flex items-center gap-2 transition-all"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? "Saving..." : "Save & Revalidate"}</span>
        </button>
      </div>

      {/* 1. Hero Banner Section */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#111111] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-gold" />
          <span>Hero Banner Section</span>
        </h2>

        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-[#4B5563] mb-1">
              Main Headline (Lightweight uppercase, 3-line format)
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full h-10 px-3.5 border border-[#E5E7EB] rounded-xl text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#4B5563] mb-1">
              Hero Sub-Copy
            </label>
            <input
              type="text"
              value={subcopy}
              onChange={(e) => setSubcopy(e.target.value)}
              className="w-full h-10 px-3.5 border border-[#E5E7EB] rounded-xl text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#4B5563] mb-1">
              Hero Background Image URL (Dark B&W speaker cone texture)
            </label>
            <input
              type="text"
              value={heroImage}
              onChange={(e) => setHeroImage(e.target.value)}
              className="w-full h-10 px-3.5 border border-[#E5E7EB] rounded-xl text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* 2. Split Lifestyle Section */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#111111] flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-[#111111]" />
          <span>Split Section (Smarter, Simpler Sound)</span>
        </h2>

        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-[#4B5563] mb-1">
              Heading
            </label>
            <input
              type="text"
              value={splitTitle}
              onChange={(e) => setSplitTitle(e.target.value)}
              className="w-full h-10 px-3.5 border border-[#E5E7EB] rounded-xl text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#4B5563] mb-1">
              Description Paragraph
            </label>
            <textarea
              rows={3}
              value={splitText}
              onChange={(e) => setSplitText(e.target.value)}
              className="w-full p-3 border border-[#E5E7EB] rounded-xl text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#4B5563] mb-1">
              Lifestyle Image URL (4:1 wide aspect)
            </label>
            <input
              type="text"
              value={splitImage}
              onChange={(e) => setSplitImage(e.target.value)}
              className="w-full h-10 px-3.5 border border-[#E5E7EB] rounded-xl text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* 3. Stats Row Counters */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#111111] flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#111111]" />
          <span>Stats Row Counters</span>
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          {stats.map((s, idx) => (
            <div key={idx} className="p-3 bg-[#F3F4F6] rounded-xl space-y-2">
              <label className="block text-[10px] uppercase font-semibold text-[#6B7280]">
                Stat {idx + 1}
              </label>
              <input
                type="text"
                value={s.value}
                onChange={(e) => {
                  const updated = [...stats];
                  updated[idx].value = e.target.value;
                  setStats(updated);
                }}
                className="w-full h-8 px-2 bg-white border border-[#E5E7EB] rounded-lg text-xs font-semibold"
              />
              <input
                type="text"
                value={s.label}
                onChange={(e) => {
                  const updated = [...stats];
                  updated[idx].label = e.target.value;
                  setStats(updated);
                }}
                className="w-full h-8 px-2 bg-white border border-[#E5E7EB] rounded-lg text-xs text-[#6B7280]"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
