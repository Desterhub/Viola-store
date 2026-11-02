"use client";

import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { SpecItem } from "@/lib/validators/product";

interface SpecsBuilderProps {
  specs: SpecItem[];
  onChange: (specs: SpecItem[]) => void;
}

const COMMON_SPEC_SUGGESTIONS = [
  "Power Output",
  "Impedance",
  "Frequency Response",
  "Sensitivity",
  "Connectivity",
  "Dimensions (H × W × D)",
  "Weight",
  "Finish",
  "Driver Size",
  "Stylus Type",
  "THD (Total Harmonic Distortion)",
  "DAC Resolution",
];

export function SpecsBuilder({ specs, onChange }: SpecsBuilderProps) {
  const addRow = (key = "", value = "") => {
    onChange([...specs, { key, value }]);
  };

  const removeRow = (index: number) => {
    onChange(specs.filter((_, i) => i !== index));
  };

  const updateRow = (index: number, field: "key" | "value", val: string) => {
    const updated = [...specs];
    updated[index] = { ...updated[index], [field]: val };
    onChange(updated);
  };

  return (
    <div className="space-y-3">
      {/* Dynamic Key-Value Rows matching Image 4 */}
      <div className="space-y-2">
        {specs.map((item, index) => (
          <div key={index} className="flex items-center gap-2">
            <input
              type="text"
              value={item.key}
              onChange={(e) => updateRow(index, "key", e.target.value)}
              placeholder="Key (e.g. Impedance)"
              className="flex-1 h-10 px-3.5 bg-white border border-[#E5E7EB] rounded-xl text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
            />
            <input
              type="text"
              value={item.value}
              onChange={(e) => updateRow(index, "value", e.target.value)}
              placeholder="Value (e.g. 8 Ω)"
              className="flex-1 h-10 px-3.5 bg-white border border-[#E5E7EB] rounded-xl text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
            />
            <button
              type="button"
              onClick={() => removeRow(index)}
              className="p-2 text-[#9CA3AF] hover:text-[#DC2626] rounded-lg hover:bg-[#FEE2E2]/50 transition-colors"
              aria-label="Remove specification"
            >
              <Trash2 className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        ))}
      </div>

      {/* Add Specification Button */}
      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => addRow()}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111111] hover:text-black py-1 px-2.5 rounded-lg border border-dashed border-[#D1D5DB] hover:bg-[#F3F4F6] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Specification</span>
        </button>
      </div>

      {/* Quick Suggestions Chips */}
      <div className="pt-2">
        <span className="text-[11px] text-[#9CA3AF] block mb-1.5">Common Audio Specs:</span>
        <div className="flex flex-wrap gap-1.5">
          {COMMON_SPEC_SUGGESTIONS.map((suggestion) => {
            const alreadyAdded = specs.some((s) => s.key === suggestion);
            if (alreadyAdded) return null;
            return (
              <button
                key={suggestion}
                type="button"
                onClick={() => addRow(suggestion, "")}
                className="text-[11px] px-2.5 py-1 bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#374151] rounded-full transition-colors"
              >
                + {suggestion}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
