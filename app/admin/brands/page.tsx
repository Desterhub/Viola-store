"use client";

import React, { useState } from "react";
import { Plus, Trash2, CheckCircle2, Shield } from "lucide-react";
import { PillButton } from "@/components/common/PillButton";
import { toast } from "sonner";

interface BrandItem {
  id: string;
  name: string;
  slug: string;
  logo_url?: string | null;
  show_on_home: boolean;
}

const INITIAL_BRANDS: BrandItem[] = [
  { id: "1", name: "B&O", slug: "bang-olufsen", show_on_home: true },
  { id: "2", name: "KEF", slug: "kef", show_on_home: true },
  { id: "3", name: "Marantz", slug: "marantz", show_on_home: true },
  { id: "4", name: "Denon", slug: "denon", show_on_home: true },
  { id: "5", name: "Klipsch", slug: "klipsch", show_on_home: true },
  { id: "6", name: "Pure Acoustics", slug: "pure-acoustics", show_on_home: true },
  { id: "7", name: "Argon Audio", slug: "argon-audio", show_on_home: true },
  { id: "8", name: "Morel", slug: "morel", show_on_home: true },
  { id: "9", name: "Mission", slug: "mission", show_on_home: true },
  { id: "10", name: "Polk Audio", slug: "polk-audio", show_on_home: true },
  { id: "11", name: "Pylon Audio", slug: "pylon-audio", show_on_home: true },
  { id: "12", name: "Heco", slug: "heco", show_on_home: true },
  { id: "13", name: "Magnat", slug: "magnat", show_on_home: true },
];

export default function AdminBrandsPage() {
  const [brands, setBrands] = useState<BrandItem[]>(INITIAL_BRANDS);
  const [name, setName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [showOnHome, setShowOnHome] = useState(true);

  const handleAddBrand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const slug = name.toLowerCase().replace(/[^\w\s-]/g, "").replace(/\s+/g, "-");
    const newBrand: BrandItem = {
      id: `brand-${Date.now()}`,
      name: name.trim(),
      slug,
      logo_url: logoUrl.trim() || null, // Nullable per requirement #7
      show_on_home: showOnHome,
    };

    setBrands([newBrand, ...brands]);
    setName("");
    setLogoUrl("");
    toast.success(`Brand "${newBrand.name}" added`);
  };

  const toggleHomeVisibility = (id: string) => {
    setBrands(
      brands.map((b) => (b.id === id ? { ...b, show_on_home: !b.show_on_home } : b))
    );
  };

  const removeBrand = (id: string) => {
    setBrands(brands.filter((b) => b.id !== id));
    toast.success("Brand removed");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-medium text-[#111111]">Brands</h1>
        <p className="text-xs text-[#6B7280]">
          Manage audio manufacturer brands, home page logo strips, and partner listings.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form: Add Brand */}
        <div className="bg-white rounded-3xl p-6 border border-[#E5E7EB] shadow-subtle space-y-4">
          <h2 className="text-xs font-semibold text-[#111111] uppercase tracking-wider pb-2 border-b border-[#E5E7EB]">
            Add New Brand
          </h2>

          <form onSubmit={handleAddBrand} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">
                Brand Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Bowers & Wilkins"
                className="w-full h-10 px-3 bg-[#F3F4F6] rounded-xl text-xs text-[#111111] focus:outline-none focus:bg-white focus:border-[#111111] border border-transparent"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">
                Logo Image URL (Optional)
              </label>
              <input
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://... (PNG/SVG, transparent)"
                className="w-full h-10 px-3 bg-[#F3F4F6] rounded-xl text-xs text-[#111111] focus:outline-none focus:bg-white focus:border-[#111111] border border-transparent"
              />
              <p className="text-[10px] text-[#9CA3AF] mt-1">
                Logo is optional per schema requirements.
              </p>
            </div>

            <div className="flex items-center justify-between py-2">
              <span className="text-xs text-[#111111]">Show in Homepage Strip</span>
              <input
                type="checkbox"
                checked={showOnHome}
                onChange={(e) => setShowOnHome(e.target.checked)}
                className="rounded accent-[#111111] h-4 w-4"
              />
            </div>

            <PillButton type="submit" variant="primary" size="sm" className="w-full">
              Save Brand
            </PillButton>
          </form>
        </div>

        {/* List of Brands */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-[#E5E7EB] shadow-subtle space-y-4">
          <h2 className="text-xs font-semibold text-[#111111] uppercase tracking-wider pb-2 border-b border-[#E5E7EB]">
            Brand Directory ({brands.length})
          </h2>

          <div className="divide-y divide-[#F3F4F6]">
            {brands.map((brand) => (
              <div
                key={brand.id}
                className="py-3 flex items-center justify-between hover:bg-[#F9FAFB] px-2 rounded-xl transition-colors"
              >
                <div>
                  <h4 className="text-xs font-medium text-[#111111]">{brand.name}</h4>
                  <p className="text-[10px] text-[#6B7280]">slug: {brand.slug}</p>
                </div>

                <div className="flex items-center gap-4">
                  <button
                    onClick={() => toggleHomeVisibility(brand.id)}
                    className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full transition-colors ${
                      brand.show_on_home
                        ? "bg-[#DCFCE7] text-[#15803D]"
                        : "bg-[#F3F4F6] text-[#6B7280]"
                    }`}
                  >
                    {brand.show_on_home ? "On Home Strip" : "Hidden"}
                  </button>

                  <button
                    onClick={() => removeBrand(brand.id)}
                    className="p-1.5 text-[#9CA3AF] hover:text-[#DC2626] transition-colors"
                    title="Delete brand"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
