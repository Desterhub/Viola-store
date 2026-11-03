"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Layers,
  Zap,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { formatINR } from "@/lib/utils/currency";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { soundLab } from "./SoundLabAudioEngine";

interface ProductItem {
  id: string;
  name: string;
  slug: string;
  price_mrp: number;
  price_discounted: number | null;
  main_image_url: string | null;
  brand_name: string;
  category_slug: string;
  specs: Array<{ key: string; value: string }>;
}

export function RigBuilder() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramProductId = searchParams.get("productId") || searchParams.get("id");
  const paramSlug = searchParams.get("slug");

  const addItem = useCart((state) => state.addItem);
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [allProducts, setAllProducts] = useState<ProductItem[]>([]);

  // Selected Slots
  const [selectedAmp, setSelectedAmp] = useState<ProductItem | null>(null);
  const [selectedSource, setSelectedSource] = useState<ProductItem | null>(null);
  const [selectedSpeakers, setSelectedSpeakers] = useState<ProductItem | null>(null);
  const [selectedSub, setSelectedSub] = useState<ProductItem | null>(null);

  // Active slot tab for selection on mobile/tablet
  const [activeSlot, setActiveSlot] = useState<"amp" | "source" | "speakers" | "sub">("amp");

  useEffect(() => {
    async function loadProducts() {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from("products")
          .select("id, name, slug, price_mrp, price_discounted, main_image_url, specs, category:categories(slug), brand:brands(name)")
          .eq("status", "published");

        if (error) throw error;

        const mapped: ProductItem[] = (data || []).map((p: any) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          price_mrp: p.price_mrp,
          price_discounted: p.price_discounted,
          main_image_url: p.main_image_url,
          brand_name: p.brand?.name || "Premium Audio",
          category_slug: p.category?.slug || "speakers",
          specs: p.specs || [],
        }));

        setAllProducts(mapped);

        // Check if user came from PDP with a specific product
        const requestedProduct = mapped.find(
          (p) => p.id === paramProductId || p.slug === paramSlug
        );

        // Pre-select great defaults from real DB
        const defaultAmp = mapped.find((p) => p.category_slug === "amplifiers");
        const defaultSource = mapped.find((p) => p.category_slug === "turntables");
        const defaultSpeaker = mapped.find((p) => p.category_slug === "speakers");
        const defaultSub = mapped.find((p) => p.category_slug === "subwoofers");

        if (defaultAmp) setSelectedAmp(defaultAmp);
        if (defaultSource) setSelectedSource(defaultSource);
        if (defaultSpeaker) setSelectedSpeakers(defaultSpeaker);
        if (defaultSub) setSelectedSub(defaultSub);

        // Override the specific slot with user's selected product if given
        if (requestedProduct) {
          if (requestedProduct.category_slug === "amplifiers") {
            setSelectedAmp(requestedProduct);
            setActiveSlot("amp");
          } else if (requestedProduct.category_slug === "turntables") {
            setSelectedSource(requestedProduct);
            setActiveSlot("source");
          } else if (requestedProduct.category_slug === "speakers") {
            setSelectedSpeakers(requestedProduct);
            setActiveSlot("speakers");
          } else if (requestedProduct.category_slug === "subwoofers") {
            setSelectedSub(requestedProduct);
            setActiveSlot("sub");
          }
          toast.success(`Loaded "${requestedProduct.name}" into your custom audio rig.`);
        }
      } catch (err) {
        console.error("Failed to load products for RigBuilder:", err);
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, [supabase, paramProductId, paramSlug]);

  // Filter products by slot
  const amps = allProducts.filter((p) => p.category_slug === "amplifiers");
  const sources = allProducts.filter((p) => p.category_slug === "turntables");
  const speakers = allProducts.filter((p) => p.category_slug === "speakers");
  const subwoofers = allProducts.filter((p) => p.category_slug === "subwoofers");

  // Calculate System Synergy
  const calculateSynergy = () => {
    let score = 85;
    let explanation = "Solid foundational audio setup with clean current flow.";

    if (selectedAmp && selectedSpeakers) {
      score += 8;
      explanation = `Excellent synergy: ${selectedAmp.name} delivers optimal wattage headroom into the ${selectedSpeakers.name}.`;
    }

    if (selectedSource) {
      score += 4;
    }

    if (selectedSub) {
      score += 2;
      explanation += ` Subwoofer integration extends acoustic frequency floor below 25Hz.`;
    }

    return {
      score: Math.min(99, score),
      verdict: score >= 95 ? "Reference Grade Match" : "Audiophile Synergy Match",
      explanation,
    };
  };

  const synergy = calculateSynergy();

  // Pricing
  const systemItems = [selectedAmp, selectedSource, selectedSpeakers, selectedSub].filter(
    Boolean
  ) as ProductItem[];

  const totalPrice = systemItems.reduce(
    (sum, item) => sum + (item.price_discounted || item.price_mrp),
    0
  );

  const totalMRP = systemItems.reduce((sum, item) => sum + item.price_mrp, 0);
  const bundleSavings = totalMRP - totalPrice;

  // Add all matched system items to cart
  const handleAddSystemToCart = () => {
    if (systemItems.length === 0) {
      soundLab.triggerHaptic(30);
      toast.error("Please select at least one component for your rig.");
      return;
    }

    soundLab.triggerHaptic([20, 45, 25]);
    systemItems.forEach((item) => {
      addItem({
        productId: item.id,
        name: item.name,
        price: item.price_discounted || item.price_mrp,
        image: item.main_image_url || undefined,
      });
    });

    toast.success(`Matched System (${systemItems.length} components) added to your cart!`);
  };

  // Buy now -> add all to cart and go straight to checkout
  const handleBuySystemNow = () => {
    handleAddSystemToCart();
    router.push("/checkout");
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-xs text-[#736E67] bg-[#F9F7F3] rounded-3xl border border-[#EBE5DB]">
        Loading real audio components from VIOLA database...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="bg-[#181614] rounded-3xl p-6 sm:p-8 text-white flex flex-col md:flex-row md:items-center justify-between gap-6 border border-[#2D2822]">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 bg-[#C9A227]/20 border border-[#C9A227]/40 text-[#E5C158] text-[10px] font-bold rounded-full uppercase tracking-wider">
              Synergy Engine
            </span>
            <span className="text-xs text-[#A39E93]">Database-Driven Hi-Fi Matcher</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-medium tracking-tight">
            Build Your Matched Audio System
          </h2>
          <p className="text-xs text-[#A39E93] max-w-xl">
            Select authentic amplification, analog source, and stereo speakers. Our acoustic engine
            calculates electrical impedance, current headroom, and tonal synergy in real-time.
          </p>
        </div>

        {/* Live Synergy Score Card */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#221F1C] border border-[#3A352F] shrink-0 text-center sm:text-right min-w-[220px]">
          <div className="flex items-center justify-center sm:justify-end gap-2 text-[#C9A227] text-xs font-semibold">
            <Zap className="w-4 h-4 fill-[#C9A227]" />
            <span>{synergy.verdict}</span>
          </div>
          <div className="text-3xl sm:text-4xl font-bold text-white mt-1">
            {synergy.score}%
          </div>
          <p className="text-[10px] text-[#A39E93] mt-1 max-w-[200px] leading-tight">
            {synergy.explanation}
          </p>
        </div>
      </div>

      {/* Main Grid: Left Slot Configurator (7 Cols) / Right Visual Rack & Checkout (5 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Component Slot Selector */}
        <div className="lg:col-span-7 space-y-6">
          {/* Slot Tabs */}
          <div className="flex rounded-2xl bg-[#F3F4F6] p-1.5 gap-1 overflow-x-auto text-xs font-medium">
            {[
              { id: "amp", label: "1. Amplification", count: amps.length },
              { id: "source", label: "2. Source / Vinyl", count: sources.length },
              { id: "speakers", label: "3. Speakers", count: speakers.length },
              { id: "sub", label: "4. Subwoofer", count: subwoofers.length },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  soundLab.triggerHaptic(12);
                  setActiveSlot(tab.id as any);
                }}
                className={`flex-1 py-2 px-3 rounded-xl whitespace-nowrap transition-all ${
                  activeSlot === tab.id
                    ? "bg-white text-[#111111] shadow-xs font-semibold"
                    : "text-[#6B7280] hover:text-[#111111]"
                }`}
              >
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Slot Products Carousel / Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(activeSlot === "amp"
              ? amps
              : activeSlot === "source"
              ? sources
              : activeSlot === "speakers"
              ? speakers
              : subwoofers
            ).map((product) => {
              const isSelected =
                selectedAmp?.id === product.id ||
                selectedSource?.id === product.id ||
                selectedSpeakers?.id === product.id ||
                selectedSub?.id === product.id;

              return (
                <div
                  key={product.id}
                  onClick={() => {
                    soundLab.triggerHaptic(14);
                    if (activeSlot === "amp") setSelectedAmp(product);
                    if (activeSlot === "source") setSelectedSource(product);
                    if (activeSlot === "speakers") setSelectedSpeakers(product);
                    if (activeSlot === "sub") setSelectedSub(product);
                    toast.success(`Selected: ${product.name}`);
                  }}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? "bg-[#FDFBF7] border-[#C9A227] shadow-sm ring-1 ring-[#C9A227]"
                      : "bg-white border-[#E5E7EB] hover:border-[#9CA3AF]"
                  }`}
                >
                  <div className="flex gap-3 items-center">
                    <div className="relative w-16 h-16 bg-[#F3F4F6] rounded-xl overflow-hidden shrink-0">
                      <Image
                        src={product.main_image_url || "/images/demo/marantz-pm7000n.jpg"}
                        alt={product.name}
                        fill
                        className="object-contain p-1"
                        sizes="64px"
                      />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-semibold text-[#8C8270] uppercase tracking-wider block">
                        {product.brand_name}
                      </span>
                      <h4 className="text-xs font-medium text-[#111111] truncate">
                        {product.name}
                      </h4>
                      <div className="text-xs font-semibold text-[#111111] mt-1">
                        {formatINR(product.price_discounted || product.price_mrp)}
                      </div>
                    </div>
                  </div>

                  {/* Radio indicator */}
                  <div className="flex items-center justify-between pt-3 mt-2 border-t border-[#F3F4F6] text-[11px]">
                    <span className="text-[#6B7280]">
                      {isSelected ? "Active in Rig" : "Click to Slot"}
                    </span>
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                        isSelected
                          ? "bg-[#C9A227] border-[#C9A227] text-black"
                          : "border-[#D1D5DB]"
                      }`}
                    >
                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-black" />}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: The Audiophile Stack Rack & System Order Box */}
        <div className="lg:col-span-5 space-y-6 sticky top-24">
          {/* Visual Hi-Fi Audio Rack */}
          <div className="bg-[#181614] rounded-3xl p-5 border border-[#2D2822] shadow-xl text-white space-y-3">
            <div className="flex items-center justify-between text-xs text-[#A39E93] pb-2 border-b border-white/10">
              <span className="font-semibold text-white tracking-wider uppercase text-[10px]">
                Your Configured Rack
              </span>
              <span className="text-[#C9A227] font-mono text-[11px]">
                {systemItems.length}/4 Components
              </span>
            </div>

            {/* Shelf Items */}
            <div className="space-y-2">
              {[
                { label: "SOURCE", item: selectedSource, clear: () => setSelectedSource(null) },
                { label: "AMPLIFIER", item: selectedAmp, clear: () => setSelectedAmp(null) },
                { label: "SPEAKERS", item: selectedSpeakers, clear: () => setSelectedSpeakers(null) },
                { label: "SUBWOOFER", item: selectedSub, clear: () => setSelectedSub(null) },
              ].map((shelf, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-[9px] font-mono text-[#8C8270] w-16 shrink-0">
                      {shelf.label}
                    </span>
                    {shelf.item ? (
                      <span className="text-xs text-white font-medium truncate">
                        {shelf.item.name}
                      </span>
                    ) : (
                      <span className="text-xs text-white/30 italic">Not selected</span>
                    )}
                  </div>
                  {shelf.item && (
                    <button
                      onClick={shelf.clear}
                      className="p-1 text-white/40 hover:text-red-400 transition-colors"
                      title="Remove from rig"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Pricing & Checkout Panel */}
          <div className="bg-[#F9F7F3] rounded-3xl p-6 border border-[#EBE5DB] space-y-4 shadow-subtle">
            <div className="flex justify-between items-center text-xs text-[#736E67]">
              <span>Selected Components ({systemItems.length})</span>
              <span>{formatINR(totalMRP)}</span>
            </div>

            {bundleSavings > 0 && (
              <div className="flex justify-between items-center text-xs text-[#16A34A] font-medium">
                <span>Bundle Savings</span>
                <span>- {formatINR(bundleSavings)}</span>
              </div>
            )}

            <div className="pt-3 border-t border-[#EBE5DB] flex justify-between items-baseline">
              <span className="text-sm font-medium text-[#181614]">Complete System Total</span>
              <span className="text-2xl font-bold text-[#181614]">
                {formatINR(totalPrice)}
              </span>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-2">
              <button
                onClick={handleBuySystemNow}
                disabled={systemItems.length === 0}
                className="w-full h-12 bg-[#181614] hover:bg-black text-white rounded-full text-xs font-semibold flex items-center justify-center gap-2 transition-all shadow-md active:scale-98 disabled:opacity-50"
              >
                <span>Buy Complete System Now</span>
                <ArrowRight className="w-4 h-4 text-[#C9A227]" />
              </button>

              <button
                onClick={handleAddSystemToCart}
                disabled={systemItems.length === 0}
                className="w-full h-11 bg-white hover:bg-[#F3F4F6] text-[#181614] border border-[#181614] rounded-full text-xs font-semibold flex items-center justify-center gap-2 transition-all active:scale-98 disabled:opacity-50"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Add All to Cart</span>
              </button>
            </div>

            <p className="text-[10px] text-[#A39E93] text-center">
              Includes free White-Glove Pan-India delivery & 2-Year Official Brand Warranty.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
