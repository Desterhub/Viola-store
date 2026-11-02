"use client";

import React, { useState } from "react";
import { Plus, Edit2, Trash2, Layers, CheckCircle2 } from "lucide-react";
import { PillButton } from "@/components/common/PillButton";
import { getAudioCategoryIcon } from "@/components/common/AudioIcons";
import { NAVIGATION_CATEGORIES } from "@/lib/constants/navigation";
import { toast } from "sonner";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState(NAVIGATION_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState(NAVIGATION_CATEGORIES[0]);
  const [newSubName, setNewSubName] = useState("");

  const handleAddSubcategory = () => {
    if (!newSubName.trim()) return;
    const slug = newSubName.toLowerCase().replace(/\s+/g, "-");
    const updated = {
      ...selectedCategory,
      subcategories: [
        ...selectedCategory.subcategories,
        { name: newSubName.trim(), slug },
      ],
    };

    setCategories(
      categories.map((c) => (c.slug === selectedCategory.slug ? updated : c))
    );
    setSelectedCategory(updated);
    setNewSubName("");
    toast.success(`Subcategory "${newSubName}" added`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-medium text-[#111111]">Categories & Subcategories</h1>
        <p className="text-xs text-[#6B7280]">
          Manage the audio taxonomy, icon assignments, and subcategory trees.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: 5 Core Audio Categories */}
        <div className="bg-white rounded-3xl p-6 border border-[#E5E7EB] shadow-subtle space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
            <h2 className="text-xs font-semibold text-[#111111] uppercase tracking-wider">
              Root Categories ({categories.length})
            </h2>
          </div>

          <div className="space-y-2">
            {categories.map((cat) => {
              const isSelected = selectedCategory.slug === cat.slug;
              return (
                <div
                  key={cat.slug}
                  onClick={() => setSelectedCategory(cat)}
                  className={`flex items-center justify-between p-3.5 rounded-2xl cursor-pointer transition-all duration-150 ${
                    isSelected
                      ? "bg-[#F3F4F6] border border-gold"
                      : "hover:bg-[#F9FAFB] border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="text-[#111111]">
                      {getAudioCategoryIcon(cat.slug, "w-6 h-6")}
                    </div>
                    <div>
                      <h3 className="text-xs font-medium text-[#111111]">{cat.name}</h3>
                      <p className="text-[11px] text-[#6B7280]">
                        {cat.subcategories.length} subcategories
                      </p>
                    </div>
                  </div>
                  {isSelected && <CheckCircle2 className="w-4 h-4 text-gold" />}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Subcategories of Selected Category */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-[#E5E7EB] shadow-subtle space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#E5E7EB] gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#111111]">
                {selectedCategory.name} Subcategories
              </h2>
              <p className="text-xs text-[#6B7280]">
                Configure available subcategories for {selectedCategory.name} products.
              </p>
            </div>
          </div>

          {/* Add Subcategory input */}
          <div className="flex gap-2">
            <input
              type="text"
              value={newSubName}
              onChange={(e) => setNewSubName(e.target.value)}
              placeholder={`Add new subcategory for ${selectedCategory.name}...`}
              className="flex-1 h-10 px-4 bg-[#F3F4F6] rounded-full text-xs text-[#111111] focus:outline-none focus:bg-white focus:border-[#111111] border border-transparent"
            />
            <PillButton
              variant="primary"
              size="sm"
              onClick={handleAddSubcategory}
              icon={<Plus className="w-3.5 h-3.5" />}
            >
              Add Subcategory
            </PillButton>
          </div>

          {/* Subcategories List */}
          <div className="divide-y divide-[#F3F4F6]">
            {selectedCategory.subcategories.map((sub, index) => (
              <div
                key={sub.slug}
                className="py-3 flex items-center justify-between hover:bg-[#F9FAFB] px-2 rounded-xl transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-[#9CA3AF] w-5">
                    {index + 1}.
                  </span>
                  <div>
                    <h4 className="text-xs font-medium text-[#111111]">{sub.name}</h4>
                    <p className="text-[10px] text-[#6B7280] font-mono">
                      slug: {sub.slug}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const updatedSubs = selectedCategory.subcategories.filter(
                        (s) => s.slug !== sub.slug
                      );
                      const updatedCat = {
                        ...selectedCategory,
                        subcategories: updatedSubs,
                      };
                      setCategories(
                        categories.map((c) =>
                          c.slug === selectedCategory.slug ? updatedCat : c
                        )
                      );
                      setSelectedCategory(updatedCat);
                      toast.success(`Removed "${sub.name}"`);
                    }}
                    className="p-1.5 text-[#9CA3AF] hover:text-[#DC2626] rounded-lg transition-colors"
                    title="Delete subcategory"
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
