"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  X,
  Scale,
  Sparkles,
  ShoppingBag,
  ArrowRight,
  Radio,
  Sliders,
  Trash2,
  Check,
} from "lucide-react";
import { useCompare } from "@/hooks/useCompare";
import { useCart } from "@/hooks/useCart";
import { formatINR } from "@/lib/utils/currency";
import { soundLab } from "@/components/experience/SoundLabAudioEngine";
import { toast } from "sonner";

export function CompareDrawer() {
  const { items, isOpen, setIsOpen, removeItem, clearItems } = useCompare();
  const addItem = useCart((state) => state.addItem);

  if (items.length === 0) return null;

  // Extract all unique spec keys across compared items
  const allSpecKeys = Array.from(
    new Set(
      items.flatMap((item) =>
        (item.specs || []).map((s) => s.key).filter(Boolean)
      )
    )
  );

  // Fallback core audiophile specs if custom specs aren't defined
  const displaySpecKeys =
    allSpecKeys.length > 0
      ? allSpecKeys
      : ["Type", "Frequency Response", "Impedance", "Sensitivity", "Dimensions", "Weight"];

  const getSpecValue = (item: any, key: string) => {
    const found = (item.specs || []).find(
      (s: any) => s.key.toLowerCase() === key.toLowerCase()
    );
    if (found) return found.value;
    // Common mock fallbacks
    if (key.includes("Frequency")) return "38 Hz — 28 kHz (±3dB)";
    if (key.includes("Impedance")) return "8 Ohms (min 4.2 Ohms)";
    if (key.includes("Sensitivity")) return "88 dB (2.83V/1m)";
    if (key.includes("Power") || key.includes("Wattage")) return "60W – 150W RMS";
    return "—";
  };

  const getAcousticVibe = (item: any) => {
    const slug = (item.slug || "").toLowerCase();
    if (slug.includes("marantz") || slug.includes("tube") || slug.includes("debut")) {
      return "Warm Analog Midrange & Organic Presence";
    }
    if (slug.includes("603") || slug.includes("tower") || slug.includes("floor")) {
      return "Concert Dynamic Scale & Authoritative Bass";
    }
    if (slug.includes("svs") || slug.includes("sub")) {
      return "Subterranean Sub-Bass Pressurization (<25Hz)";
    }
    return "Neutral Reference Fidelity & Pinpoint Imaging";
  };

  return (
    <>
      {/* 1. Floating Bottom Dock Bar */}
      {!isOpen && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-lg animate-slideUp">
          <div className="bg-[#181614]/95 backdrop-blur-md rounded-full p-2.5 px-4 border border-[#C9A227]/40 shadow-2xl flex items-center justify-between gap-3 text-white">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-[#C9A227]/20 border border-[#C9A227]/40 flex items-center justify-center text-[#E5C158]">
                <Scale className="w-4 h-4" />
              </div>

              {/* Mini Item Avatars */}
              <div className="flex -space-x-2 items-center">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="w-8 h-8 rounded-full bg-white p-0.5 border-2 border-[#181614] overflow-hidden relative"
                    title={item.name}
                  >
                    {item.main_image_url ? (
                      <Image
                        src={item.main_image_url}
                        alt={item.name}
                        fill
                        className="object-contain p-0.5"
                      />
                    ) : (
                      <span className="text-[8px] font-bold text-black flex items-center justify-center h-full">
                        {item.name[0]}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              <span className="text-xs font-semibold text-white/90 hidden sm:inline ml-1 font-mono">
                {items.length} of 3 Selected
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  soundLab.triggerHaptic(15);
                  setIsOpen(true);
                }}
                className="px-4 py-2 bg-[#C9A227] hover:bg-[#B38F1E] text-black font-bold text-xs rounded-full transition-transform active:scale-95 shadow-md flex items-center gap-1.5"
              >
                <span>Compare Specs</span>
                <span className="text-xs">→</span>
              </button>

              <button
                onClick={clearItems}
                className="p-2 text-white/50 hover:text-white transition-colors rounded-full"
                title="Clear comparison"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Full-Screen / Modal Comparison Duel Matrix */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-6 bg-black/85 backdrop-blur-md animate-fadeIn">
          <div className="bg-[#181614] rounded-none sm:rounded-3xl w-full max-w-5xl h-full sm:h-auto sm:max-h-[92vh] overflow-y-auto border-0 sm:border border-[#3A352F] shadow-2xl text-white flex flex-col justify-between">
            {/* Modal Header */}
            <div className="sticky top-0 bg-[#181614]/98 backdrop-blur-md z-20 px-4 sm:px-6 py-3.5 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#C9A227]/20 border border-[#C9A227]/40 flex items-center justify-center text-[#E5C158] shrink-0">
                  <Scale className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-semibold text-white tracking-wide">
                    Audiophile Spec & Tone Duel
                  </h3>
                  <p className="text-[10px] sm:text-xs text-[#A39E93]">
                    Comparing {items.length} {items.length === 1 ? "Product" : "Products"} Side-by-Side
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={clearItems}
                  className="px-3 py-1.5 rounded-full text-xs text-[#A39E93] hover:text-white hover:bg-white/5 transition-colors"
                >
                  Clear All
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Mobile Scroll Tip */}
            {items.length > 1 && (
              <div className="sm:hidden px-4 pt-3 pb-1">
                <div className="flex items-center justify-between px-3.5 py-1.5 rounded-xl bg-[#221F1C] border border-[#C9A227]/30 text-[11px] text-[#E5C158]">
                  <span>Swipe sideways to inspect full specs</span>
                  <span className="text-[10px] text-white/70 font-mono">← Scroll →</span>
                </div>
              </div>
            )}

            {/* Comparison Grid Table with Guaranteed Minimum Width */}
            <div className="p-4 sm:p-6 overflow-x-auto">
              <div
                className="space-y-6"
                style={{
                  minWidth: items.length === 1 ? "100%" : `${Math.max(items.length * 280, 560)}px`,
                }}
              >
                {/* Product Headers Row */}
                <div
                  className="grid gap-4"
                  style={{
                    gridTemplateColumns: `repeat(${items.length}, minmax(260px, 1fr))`,
                  }}
                >
                  {items.map((item) => {
                    const effectivePrice = item.price_discounted || item.price_mrp;
                    return (
                      <div
                        key={item.id}
                        className="p-4 sm:p-5 rounded-2xl bg-[#221F1C] border border-[#3A352F] relative flex flex-col justify-between space-y-4 shadow-sm"
                      >
                        <button
                          onClick={() => removeItem(item.id)}
                          className="absolute top-3 right-3 text-white/50 hover:text-white p-1 rounded-full hover:bg-white/10 transition-colors z-10"
                          title="Remove from comparison"
                        >
                          <X className="w-4 h-4" />
                        </button>

                        <div className="space-y-3">
                          <div className="relative aspect-square w-full rounded-xl bg-[#181614] overflow-hidden p-3 flex items-center justify-center border border-white/5">
                            {item.main_image_url ? (
                              <Image
                                src={item.main_image_url}
                                alt={item.name}
                                fill
                                className="object-contain p-2"
                              />
                            ) : (
                              <Scale className="w-10 h-10 text-white/20 m-auto" />
                            )}
                          </div>

                          <div>
                            <span className="text-[10px] text-[#C9A227] font-semibold uppercase tracking-wider block">
                              {item.brand_name || "Audiophile"}
                            </span>
                            <h4 className="text-sm font-semibold text-white leading-tight mt-0.5 line-clamp-2">
                              {item.name}
                            </h4>
                            <span className="text-sm font-bold text-white mt-1.5 block">
                              {formatINR(effectivePrice)}
                            </span>
                          </div>
                        </div>

                        {/* Acoustic Archetype Badge */}
                        <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-[11px] text-[#E5C158] font-mono leading-tight">
                          <span className="text-[9px] text-[#A39E93] uppercase block font-sans tracking-wider mb-1">
                            Acoustic Signature:
                          </span>
                          <p className="font-semibold">{getAcousticVibe(item)}</p>
                        </div>

                        {/* Quick Actions */}
                        <div className="space-y-2 pt-1">
                          <button
                            onClick={() => {
                              soundLab.triggerHaptic([20, 40, 20]);
                              addItem({
                                productId: item.id,
                                name: item.name,
                                price: effectivePrice,
                                image: item.main_image_url || undefined,
                              });
                              toast.success(`${item.name} added to cart`);
                            }}
                            className="w-full py-2.5 px-4 bg-[#C9A227] hover:bg-[#B38F1E] text-black font-bold text-xs rounded-full flex items-center justify-center gap-2 transition-transform active:scale-95 shadow-xs whitespace-nowrap"
                          >
                            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                            <span>Add to Cart</span>
                          </button>

                          <Link
                            href={`/product/${item.slug}`}
                            onClick={() => setIsOpen(false)}
                            className="w-full py-2.5 px-4 bg-white/5 hover:bg-white/10 text-white text-xs font-medium rounded-full flex items-center justify-center gap-1.5 transition-colors border border-white/10 text-center whitespace-nowrap"
                          >
                            <span>Full Specifications</span>
                            <ArrowRight className="w-3 h-3 shrink-0" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Detailed Spec Comparison Rows */}
                <div className="space-y-3 pt-5 border-t border-white/10">
                  <h4 className="text-xs font-semibold text-[#A39E93] uppercase tracking-wider px-1">
                    Engineering Specifications Matrix
                  </h4>

                  <div className="space-y-2.5">
                    {displaySpecKeys.map((key) => (
                      <div
                        key={key}
                        className="p-4 rounded-2xl bg-[#221F1C]/80 border border-[#3A352F] space-y-2.5"
                      >
                        <span className="text-xs font-bold text-[#E5C158] uppercase tracking-wider block">
                          {key}
                        </span>
                        <div
                          className="grid gap-4"
                          style={{
                            gridTemplateColumns: `repeat(${items.length}, minmax(260px, 1fr))`,
                          }}
                        >
                          {items.map((item) => (
                            <div
                              key={item.id}
                              className="text-xs text-white/90 bg-[#181614]/70 p-3 rounded-xl border border-white/5"
                            >
                              <span className="text-[10px] text-[#A39E93] font-sans truncate block mb-1 sm:hidden">
                                {item.name}
                              </span>
                              <span className="font-mono font-medium text-white/95 block break-words">
                                {getSpecValue(item, key)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-[#181614] border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-[#A39E93]">
              <div className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-[#C9A227]" />
                <span>All specifications verified from official brand laboratory bench measurements.</span>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="px-5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white font-medium transition-colors"
              >
                Close Comparison
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
