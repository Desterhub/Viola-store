"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Sliders,
  Volume2,
  Sparkles,
  Check,
  ArrowRight,
  Compass,
  ShoppingBag,
  Layers,
} from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { formatINR } from "@/lib/utils/currency";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { soundLab } from "./SoundLabAudioEngine";

interface RealSpeaker {
  id: string;
  name: string;
  slug: string;
  price_mrp: number;
  price_discounted: number | null;
  main_image_url: string | null;
  brand_name: string;
  category_slug: string;
}

interface RoomPreset {
  id: string;
  name: string;
  dimensions: string;
  description: string;
  bgGradient: string;
}

const ROOM_PRESETS: RoomPreset[] = [
  {
    id: "living-room",
    name: "Modern Minimalist Living Room",
    dimensions: "5.5m × 4.2m (23 sq m)",
    description: "Hardwood floors, floor-to-ceiling glass, medium reverberation time (~0.6s).",
    bgGradient: "from-[#F7F5F0] to-[#EBE5DB]",
  },
  {
    id: "vinyl-den",
    name: "Cozy Analog Vinyl Den",
    dimensions: "4.0m × 3.6m (14 sq m)",
    description: "Heavy rugs, wood bookshelves, naturally damped warm acoustics.",
    bgGradient: "from-[#F2ECE1] to-[#DCD2C0]",
  },
  {
    id: "studio",
    name: "Acoustically Treated Studio",
    dimensions: "6.0m × 4.8m (29 sq m)",
    description: "Bass traps in corners, wall diffusion panels, surgical reference response.",
    bgGradient: "from-[#ECE8DF] to-[#D5CEC0]",
  },
  {
    id: "theater",
    name: "Cinematic Lounge",
    dimensions: "7.0m × 5.0m (35 sq m)",
    description: "Plush seating, heavy drapes, low light, deep bass pressurization.",
    bgGradient: "from-[#E6DFD1] to-[#C9BEAA]",
  },
];

export function RoomAcousticVisualizer() {
  const searchParams = useSearchParams();
  const paramSpeakerId = searchParams.get("speakerId") || searchParams.get("productId");
  const addItem = useCart((state) => state.addItem);
  const supabase = createClient();

  const [selectedRoomId, setSelectedRoomId] = useState("living-room");
  const [speakerDistance, setSpeakerDistance] = useState(2.4); // meters apart
  const [listenerDistance, setListenerDistance] = useState(2.6); // meters from speakers
  const [subwooferPlacement, setSubwooferPlacement] = useState<"corner" | "center">("corner");

  const [dbSpeakers, setDbSpeakers] = useState<RealSpeaker[]>([]);
  const [customSpeaker, setCustomSpeaker] = useState<RealSpeaker | null>(null);

  useEffect(() => {
    async function loadSpeakers() {
      try {
        const { data, error } = await supabase
          .from("products")
          .select("id, name, slug, price_mrp, price_discounted, main_image_url, category:categories!inner(slug), brand:brands(name)")
          .in("category.slug", ["speakers", "subwoofers"])
          .eq("status", "published");

        if (error) throw error;

        const mapped: RealSpeaker[] = (data || []).map((p: any) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          price_mrp: p.price_mrp,
          price_discounted: p.price_discounted,
          main_image_url: p.main_image_url,
          brand_name: p.brand?.name || "Premium Audio",
          category_slug: p.category?.slug || "speakers",
        }));

        setDbSpeakers(mapped);

        if (paramSpeakerId) {
          const match = mapped.find((s) => s.id === paramSpeakerId || s.slug === paramSpeakerId);
          if (match) {
            setCustomSpeaker(match);
            toast.success(`Positioning "${match.name}" in the acoustic space.`);
          }
        }
      } catch (err) {
        console.error("Failed to load speakers for Room Visualizer:", err);
      }
    }

    loadSpeakers();
  }, [supabase, paramSpeakerId]);

  const room = ROOM_PRESETS.find((r) => r.id === selectedRoomId) || ROOM_PRESETS[0];

  // Pick best real speaker for current room
  const recommendedSpeaker =
    customSpeaker ||
    (selectedRoomId === "vinyl-den"
      ? dbSpeakers.find((s) => s.slug.includes("bookshelf") || s.slug.includes("meta")) ||
        dbSpeakers[0]
      : dbSpeakers.find((s) => s.slug.includes("floor") || s.slug.includes("603")) ||
        dbSpeakers[0]) || {
      id: "7f694f09-83be-4617-85f7-52a36042c571",
      name: "603 S3 Floor-standing Speakers",
      slug: "bowers-wilkins-603-s3-floor-standing-speakers",
      price_mrp: 210000,
      price_discounted: 185000,
      main_image_url: "/images/demo/bw-603-s3.jpg",
      brand_name: "Bowers & Wilkins",
      category_slug: "speakers",
    };

  // Calculate Equilateral Triangle Sweet Spot accuracy
  const ratio = speakerDistance / listenerDistance;
  const isPerfectSweetSpot = Math.abs(ratio - 1.0) < 0.15;
  const sweetSpotScore = Math.max(60, Math.min(100, Math.round(100 - Math.abs(ratio - 1.0) * 80)));

  return (
    <div className="bg-[#181614] rounded-3xl p-6 sm:p-10 border border-[#2D2822] shadow-2xl text-white space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 bg-[#C9A227]/20 border border-[#C9A227]/40 text-[#E5C158] text-[10px] font-bold rounded-full uppercase tracking-wider">
              Acoustic Simulation
            </span>
            <span className="text-xs text-[#A39E93]">Room Dispersion & Sweet Spot</span>
          </div>
          <h2 className="text-2xl font-medium tracking-tight text-white mt-1">
            Sound Space Acoustic Visualizer
          </h2>
        </div>

        {/* Room Presets Dropdown / Buttons */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {ROOM_PRESETS.map((preset) => (
            <button
              key={preset.id}
              onClick={() => {
                soundLab.triggerHaptic(14);
                setSelectedRoomId(preset.id);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors border ${
                selectedRoomId === preset.id
                  ? "bg-[#C9A227] text-black font-semibold border-[#C9A227]"
                  : "bg-white/10 text-white/80 border-white/10 hover:bg-white/20"
              }`}
            >
              {preset.name.split(" ")[0]} Room
            </button>
          ))}
        </div>
      </div>

      {/* Main Simulation View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Interactive 2D Sound Room Top-Down Canvas (7 Cols) */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="relative w-full aspect-4/3 max-w-lg bg-[#221F1C] rounded-3xl p-6 border border-[#3A352F] shadow-2xl overflow-hidden flex flex-col justify-between">
            {/* Room Boundary Grid */}
            <div className="absolute inset-4 border border-dashed border-white/10 rounded-2xl pointer-events-none" />

            {/* Front Wall with Left & Right Speakers */}
            <div className="relative z-10 flex justify-between items-center px-8 pt-2">
              {/* Left Speaker */}
              <div
                className="flex flex-col items-center transition-all duration-300"
                style={{
                  transform: `translateX(-${(speakerDistance - 2.0) * 15}px)`,
                }}
              >
                <div className="w-8 h-12 bg-linear-to-b from-[#332D24] to-[#181614] border-2 border-[#C9A227] rounded-md shadow-xl flex flex-col items-center justify-around p-1">
                  <div className="w-3 h-3 rounded-full bg-[#C9A227]" />
                  <div className="w-5 h-5 rounded-full bg-[#181614] border border-[#C9A227]" />
                </div>
                <span className="text-[9px] font-mono text-[#C9A227] mt-1">L TOWER</span>

                {/* Left Sound Wave Dispersion Arcs */}
                <div className="absolute top-12 left-2 pointer-events-none">
                  <div className="w-24 h-24 rounded-full border border-[#C9A227]/30 animate-ping opacity-25" />
                </div>
              </div>

              {/* Center TV / Console */}
              <div className="w-24 h-3 bg-white/10 rounded-sm border border-white/20 text-[8px] text-center text-white/40 font-mono">
                DISPLAY CONSOLE
              </div>

              {/* Right Speaker */}
              <div
                className="flex flex-col items-center transition-all duration-300"
                style={{
                  transform: `translateX(${(speakerDistance - 2.0) * 15}px)`,
                }}
              >
                <div className="w-8 h-12 bg-linear-to-b from-[#332D24] to-[#181614] border-2 border-[#C9A227] rounded-md shadow-xl flex flex-col items-center justify-around p-1">
                  <div className="w-3 h-3 rounded-full bg-[#C9A227]" />
                  <div className="w-5 h-5 rounded-full bg-[#181614] border border-[#C9A227]" />
                </div>
                <span className="text-[9px] font-mono text-[#C9A227] mt-1">R TOWER</span>

                {/* Right Sound Wave Dispersion Arcs */}
                <div className="absolute top-12 right-2 pointer-events-none">
                  <div className="w-24 h-24 rounded-full border border-[#C9A227]/30 animate-ping opacity-25" />
                </div>
              </div>
            </div>

            {/* Subwoofer Indicator in Room */}
            <div
              className={`absolute top-4 ${
                subwooferPlacement === "corner" ? "left-4" : "left-1/2 -translate-x-1/2"
              } transition-all duration-500`}
            >
              <div className="w-7 h-7 bg-[#1A1815] border border-[#C9A227] rounded-md flex items-center justify-center text-[7px] font-bold text-[#C9A227]">
                SUB
              </div>
            </div>

            {/* Acoustic Sweet Spot & Equilateral Triangle Rays */}
            <div className="relative z-10 flex flex-col items-center">
              {/* Triangle Convergence Point */}
              <div
                className="relative flex flex-col items-center transition-all duration-300"
                style={{
                  transform: `translateY(-${(listenerDistance - 2.0) * 12}px)`,
                }}
              >
                {/* Sweet Spot Glow */}
                <div
                  className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${
                    isPerfectSweetSpot
                      ? "bg-[#C9A227]/20 border border-[#C9A227] shadow-[0_0_24px_rgba(201,162,39,0.5)]"
                      : "bg-white/5 border border-white/20"
                  }`}
                >
                  <div className="w-8 h-8 rounded-full bg-[#181614] border border-[#C9A227] flex items-center justify-center text-[10px]">
                    🪑
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-white mt-1">
                  LISTENER POSITION
                </span>
                <span
                  className={`text-[9px] font-mono px-2 py-0.5 rounded-full mt-0.5 ${
                    isPerfectSweetSpot
                      ? "bg-[#16A34A] text-white"
                      : "bg-[#C9A227]/20 text-[#E5C158]"
                  }`}
                >
                  {isPerfectSweetSpot ? "PERFECT SWEET SPOT" : "SUB-OPTIMAL ANGLE"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Acoustic Parameter Tuning Controls (5 Cols) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="p-5 rounded-2xl bg-[#221F1C] border border-[#3A352F] space-y-4">
            <div>
              <span className="text-[10px] text-[#A39E93] uppercase font-mono block">
                Selected Environment
              </span>
              <h3 className="text-base font-semibold text-white mt-0.5">{room.name}</h3>
              <p className="text-xs text-[#D8D2C5] mt-1">{room.description}</p>
            </div>

            {/* Sweet Spot Meter */}
            <div className="p-3 bg-white/5 rounded-xl border border-white/10 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-[#A39E93] uppercase font-mono block">
                  Stereo Imaging Accuracy
                </span>
                <span className="text-xl font-bold text-[#C9A227]">
                  {sweetSpotScore}% Score
                </span>
              </div>
              <Compass className="w-6 h-6 text-[#C9A227]" />
            </div>

            {/* Distance Slider: Speaker Separation */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#A39E93]">Speaker Separation</span>
                <span className="text-white font-mono font-semibold">{speakerDistance} meters</span>
              </div>
              <input
                type="range"
                min="1.6"
                max="3.6"
                step="0.1"
                value={speakerDistance}
                onChange={(e) => setSpeakerDistance(parseFloat(e.target.value))}
                className="w-full accent-[#C9A227] cursor-pointer"
              />
            </div>

            {/* Distance Slider: Listener Distance */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#A39E93]">Listening Distance</span>
                <span className="text-white font-mono font-semibold">{listenerDistance} meters</span>
              </div>
              <input
                type="range"
                min="1.8"
                max="4.0"
                step="0.1"
                value={listenerDistance}
                onChange={(e) => setListenerDistance(parseFloat(e.target.value))}
                className="w-full accent-[#C9A227] cursor-pointer"
              />
            </div>

            {/* Subwoofer Placement Switcher */}
            <div className="pt-2">
              <span className="text-xs text-[#A39E93] block mb-2">Subwoofer Room Loading</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setSubwooferPlacement("corner")}
                  className={`p-2.5 rounded-xl text-xs font-medium border text-center transition-all ${
                    subwooferPlacement === "corner"
                      ? "bg-[#C9A227] text-black font-semibold border-[#C9A227]"
                      : "bg-white/5 text-white/80 border-white/10 hover:bg-white/10"
                  }`}
                >
                  Corner Loading (+6dB)
                </button>
                <button
                  onClick={() => setSubwooferPlacement("center")}
                  className={`p-2.5 rounded-xl text-xs font-medium border text-center transition-all ${
                    subwooferPlacement === "center"
                      ? "bg-[#C9A227] text-black font-semibold border-[#C9A227]"
                      : "bg-white/5 text-white/80 border-white/10 hover:bg-white/10"
                  }`}
                >
                  Mid-Wall (Linear)
                </button>
              </div>
            </div>
          </div>

          {/* Real Database Recommended Speaker for this space */}
          <div className="bg-[#221F1C] p-4 rounded-2xl border border-[#3A352F] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-[#C9A227] font-semibold uppercase tracking-wider">
                Acoustically Matched Speaker
              </span>
              <span className="text-[10px] text-[#A39E93]">
                {room.dimensions}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative w-14 h-14 bg-white rounded-xl overflow-hidden shrink-0 border border-white/10">
                <Image
                  src={recommendedSpeaker.main_image_url || "/images/demo/bw-603-s3.jpg"}
                  alt={recommendedSpeaker.name}
                  fill
                  className="object-contain p-1"
                />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">
                  {recommendedSpeaker.name}
                </p>
                <p className="text-[11px] text-[#A39E93] truncate">
                  {recommendedSpeaker.brand_name}
                </p>
                <p className="text-xs font-bold text-[#E5C158] mt-0.5">
                  {formatINR(recommendedSpeaker.price_discounted || recommendedSpeaker.price_mrp)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-white/5">
              <Link
                href={`/product/${recommendedSpeaker.slug}`}
                className="py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-center text-xs text-[#D8D2C5] transition-colors"
              >
                View Specs
              </Link>
              <button
                onClick={() => {
                  soundLab.triggerHaptic([20, 40, 20]);
                  const price =
                    recommendedSpeaker.price_discounted || recommendedSpeaker.price_mrp;
                  addItem({
                    productId: recommendedSpeaker.id,
                    name: recommendedSpeaker.name,
                    price: price,
                    image: recommendedSpeaker.main_image_url || undefined,
                  });
                  toast.success(`${recommendedSpeaker.name} added to your cart!`);
                }}
                className="py-2 px-3 rounded-xl bg-[#111111] hover:bg-black text-xs text-[#C9A227] font-semibold border border-[#C9A227]/40 flex items-center justify-center gap-1.5 shadow-sm"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Add to Cart</span>
              </button>
            </div>
          </div>

          {/* Quick link to explore all speakers or pair in rig */}
          <div className="flex items-center gap-2">
            <Link
              href={`/experience?tab=rig-builder&productId=${recommendedSpeaker.id}`}
              className="flex-1 h-11 bg-white/10 hover:bg-white/20 text-white rounded-full text-xs font-medium flex items-center justify-center gap-2 transition-colors border border-white/10"
            >
              <Layers className="w-3.5 h-3.5 text-[#C9A227]" />
              <span>Pair in Rig Builder</span>
            </Link>
            <Link
              href="/shop/speakers"
              className="h-11 px-4 bg-white/5 hover:bg-white/10 text-[#A39E93] hover:text-white rounded-full text-xs font-medium flex items-center justify-center gap-1.5 transition-colors border border-white/5"
            >
              <span>All Speakers</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
