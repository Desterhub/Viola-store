"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Disc, Play, Pause, RotateCw, Volume2, ArrowRight, ShoppingBag, Sparkles } from "lucide-react";
import { soundLab } from "./SoundLabAudioEngine";
import { useCart } from "@/hooks/useCart";
import { formatINR } from "@/lib/utils/currency";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

interface VinylRecord {
  title: string;
  artist: string;
  year: string;
  color: string;
  genre: "jazz" | "vinyl" | "classical";
}

interface TurntableProduct {
  id: string;
  name: string;
  slug: string;
  price_mrp: number;
  price_discounted: number | null;
  main_image_url: string | null;
  brand_name: string;
  specs: Array<{ key: string; value: string }>;
}

const VINYL_LIBRARY: VinylRecord[] = [
  {
    title: "Kind of Blue (180g Audiophile Pressing)",
    artist: "Miles Davis",
    year: "1959",
    color: "#182C3D",
    genre: "jazz",
  },
  {
    title: "Rumours (Master Cut Series)",
    artist: "Fleetwood Mac",
    year: "1977",
    color: "#2C1B18",
    genre: "vinyl",
  },
  {
    title: "Clair de Lune & Debussy Nocturnes",
    artist: "London Philharmonic",
    year: "1963",
    color: "#28231D",
    genre: "classical",
  },
];

export function InteractiveTurntable() {
  const searchParams = useSearchParams();
  const paramProductId = searchParams.get("productId") || searchParams.get("id");
  const paramSlug = searchParams.get("slug");

  const [powerOn, setPowerOn] = useState(false);
  const [rpm, setRpm] = useState<33 | 45>(33);
  const [needleDropped, setNeedleDropped] = useState(false);
  const [selectedRecordIndex, setSelectedRecordIndex] = useState(0);
  const [tonearmAngle, setTonearmAngle] = useState(0); // 0 = parked, 28 = playing groove
  const addItem = useCart((state) => state.addItem);
  const supabase = createClient();

  const [turntables, setTurntables] = useState<TurntableProduct[]>([]);
  const [selectedTurntableIndex, setSelectedTurntableIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadTurntables() {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from("products")
          .select("id, name, slug, price_mrp, price_discounted, main_image_url, specs, category:categories!inner(slug), brand:brands(name)")
          .eq("category.slug", "turntables")
          .eq("status", "published");

        if (error) throw error;

        const mapped: TurntableProduct[] = (data || []).map((p: any) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          price_mrp: p.price_mrp,
          price_discounted: p.price_discounted,
          main_image_url: p.main_image_url,
          brand_name: p.brand?.name || "Pro-Ject Audio",
          specs: p.specs || [],
        }));

        setTurntables(mapped);

        // Pre-select if param provided
        if (paramProductId || paramSlug) {
          const matchIdx = mapped.findIndex(
            (t) => t.id === paramProductId || t.slug === paramSlug
          );
          if (matchIdx !== -1) {
            setSelectedTurntableIndex(matchIdx);
          }
        }
      } catch (err) {
        console.error("Failed to load real turntables from DB:", err);
      } finally {
        setLoading(false);
      }
    }

    loadTurntables();
  }, [supabase, paramProductId, paramSlug]);

  const activeTurntable = turntables[selectedTurntableIndex] || {
    id: "bcbce6ec-6eea-4a2d-9e55-a7b587b481a5",
    name: "Debut Carbon EVO Turntable",
    slug: "project-debut-carbon-evo-turntable",
    price_mrp: 68000,
    price_discounted: 62000,
    main_image_url: "/images/demo/project-debut-carbon.jpg",
    brand_name: "Pro-Ject",
    specs: [],
  };

  const currentRecord = VINYL_LIBRARY[selectedRecordIndex];

  // Handle platter power
  const togglePower = () => {
    soundLab.unlockAudio();
    const nextPower = !powerOn;
    setPowerOn(nextPower);
    soundLab.triggerHaptic(nextPower ? [15, 30, 20] : 15);
    if (!nextPower) {
      // If power cut, lift needle and stop
      setNeedleDropped(false);
      setTonearmAngle(0);
      soundLab.stop();
      soundLab.setVinylCrackle(0);
      toast.info("Turntable motor stopped");
    } else {
      toast.success("Turntable motor engaged • 33 ⅓ RPM");
    }
  };

  // Handle dropping / lifting tonearm needle
  const handleNeedleToggle = () => {
    soundLab.unlockAudio();
    if (!powerOn) {
      soundLab.triggerHaptic(30);
      toast.error("Turn ON the platter motor first to spin the vinyl.");
      return;
    }

    if (!needleDropped) {
      // Lower needle to groove with authentic mechanical tactile drop
      setTonearmAngle(28);
      soundLab.triggerHaptic([25, 45, 30]);
      soundLab.playNeedleDrop(() => {
        setNeedleDropped(true);
        soundLab.start(currentRecord.genre);
        toast.success(`Needle dropped on "${currentRecord.title}"`);
      });
    } else {
      // Lift tonearm
      soundLab.triggerHaptic(15);
      setNeedleDropped(false);
      setTonearmAngle(0);
      soundLab.stop();
      soundLab.setVinylCrackle(0);
      toast.info("Tonearm lifted • Cue parked");
    }
  };

  // Switch vinyl record
  const selectRecord = (index: number) => {
    soundLab.triggerHaptic(16);
    setSelectedRecordIndex(index);
    if (needleDropped && powerOn) {
      soundLab.stop();
      soundLab.start(VINYL_LIBRARY[index].genre);
    }
    toast.success(`Loaded: ${VINYL_LIBRARY[index].title}`);
  };

  // Stop sound if component unmounts
  useEffect(() => {
    return () => {
      soundLab.stop();
      soundLab.setVinylCrackle(0);
    };
  }, []);

  return (
    <div className="bg-[#181614] rounded-3xl p-6 sm:p-10 border border-[#2D2822] shadow-2xl text-white space-y-8">
      {/* Console Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 bg-[#C9A227]/20 border border-[#C9A227]/40 text-[#E5C158] text-[10px] font-bold rounded-full tracking-widest uppercase">
              Analog Turntable Deck
            </span>
            <span className="text-xs text-[#A39E93]">
              {activeTurntable.brand_name} Precision Deck
            </span>
          </div>
          <div className="flex items-center gap-3 mt-1">
            <h2 className="text-2xl font-medium tracking-tight text-white">
              {activeTurntable.name}
            </h2>
            {turntables.length > 1 && (
              <select
                value={selectedTurntableIndex}
                onChange={(e) => setSelectedTurntableIndex(parseInt(e.target.value))}
                className="bg-[#221F1C] border border-[#3A352F] text-xs text-[#C9A227] rounded-xl px-2.5 py-1 focus:outline-none cursor-pointer"
              >
                {turntables.map((t, idx) => (
                  <option key={t.id} value={idx}>
                    Switch: {t.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Console Controls: Power + RPM */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              soundLab.triggerHaptic(14);
              setRpm(rpm === 33 ? 45 : 33);
            }}
            className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/10 transition-colors"
          >
            {rpm} ⅓ RPM
          </button>
          <button
            onClick={togglePower}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold flex items-center gap-2 transition-all ${
              powerOn
                ? "bg-[#C9A227] text-black font-bold shadow-lg"
                : "bg-white/10 hover:bg-white/20 text-white"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                powerOn ? "bg-black animate-ping" : "bg-[#736E67]"
              }`}
            />
            <span>{powerOn ? "MOTOR RUNNING" : "START MOTOR"}</span>
          </button>
        </div>
      </div>

      {/* Main Turntable Deck Display */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Side: Platter & Vinyl Record (7 Cols) */}
        <div className="lg:col-span-7 flex justify-center">
          <div className="relative w-72 sm:w-96 aspect-square bg-[#221F1C] rounded-3xl p-5 border border-[#3A352F] shadow-2xl flex items-center justify-center">
            {/* Strobe speed inspection dots on edge */}
            <div className="absolute inset-4 rounded-full border border-dashed border-[#574F45] opacity-40 pointer-events-none" />

            {/* Rotating Platter & Vinyl */}
            <div
              className={`relative w-64 sm:w-80 aspect-square rounded-full flex items-center justify-center shadow-2xl transition-transform ${
                powerOn ? "animate-spin" : ""
              }`}
              style={{
                animationDuration: rpm === 33 ? "1.8s" : "1.33s",
                animationTimingFunction: "linear",
              }}
            >
              {/* Vinyl Grooves Body */}
              <div
                className="w-full h-full rounded-full flex items-center justify-center border-4 border-[#121110] shadow-inner"
                style={{
                  background: `radial-gradient(circle, #0F0E0D 32%, ${currentRecord.color} 33%, #141312 35%, #0B0B0A 60%, #171615 72%, #0E0D0C 90%)`,
                }}
              >
                {/* Vinyl Grooves Sheen Concentric Rings */}
                <div className="absolute inset-6 rounded-full border border-white/5 pointer-events-none" />
                <div className="absolute inset-12 rounded-full border border-white/5 pointer-events-none" />
                <div className="absolute inset-16 rounded-full border border-white/5 pointer-events-none" />
                <div className="absolute inset-20 rounded-full border border-white/10 pointer-events-none" />

                {/* Center Record Label */}
                <div className="w-24 h-24 rounded-full bg-[#C9A227] text-black p-2 flex flex-col items-center justify-center text-center shadow-md border-2 border-[#181614]">
                  <span className="font-serif text-[9px] font-bold tracking-widest uppercase">
                    VIOLA MASTER
                  </span>
                  <span className="text-[7px] font-semibold truncate max-w-[80px]">
                    {currentRecord.artist}
                  </span>
                  <div className="w-2.5 h-2.5 rounded-full bg-[#181614] my-1 border border-white/30" />
                  <span className="text-[6px] tracking-wider">{rpm} RPM</span>
                </div>
              </div>
            </div>

            {/* Carbon Fiber Tonearm Assembly */}
            <div
              onClick={handleNeedleToggle}
              title={needleDropped ? "Click to Lift Needle" : "Click to Drop Needle on Groove"}
              className="absolute top-6 right-6 w-16 h-72 cursor-pointer group select-none origin-top transition-transform duration-700 ease-out z-20"
              style={{
                transform: `rotate(${tonearmAngle}deg)`,
              }}
            >
              {/* Tonearm Base / Gimbal Bearing */}
              <div className="w-10 h-10 rounded-full bg-linear-to-b from-[#4A443B] to-[#25221D] border-2 border-[#C9A227] shadow-xl flex items-center justify-center">
                <div className="w-4 h-4 rounded-full bg-[#181614] border border-[#C9A227]/40" />
              </div>

              {/* Carbon Fiber Arm Tube */}
              <div className="w-1.5 h-44 bg-linear-to-b from-[#2A2723] via-[#4F4A42] to-[#1F1C18] mx-auto rounded-full shadow-lg" />

              {/* Headshell & Cartridge (Ortofon 2M Red) */}
              <div
                className={`w-4 h-9 mx-auto rounded-xs border shadow-lg flex items-end justify-center transition-all ${
                  needleDropped
                    ? "bg-[#DC2626] border-[#DC2626] shadow-[0_0_12px_rgba(220,38,38,0.6)]"
                    : "bg-[#7A1F1F] border-[#A83232]"
                }`}
              >
                {/* Stylus Tip Light */}
                <span
                  className={`w-1 h-1 rounded-full mb-1 ${
                    needleDropped ? "bg-white animate-ping" : "bg-white/40"
                  }`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Interactive Needle Drop Controls & Record Crate (5 Cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Active Album Card */}
          <div className="p-5 rounded-2xl bg-[#221F1C] border border-[#3A352F] space-y-3">
            <div className="flex items-center justify-between text-xs text-[#A39E93]">
              <span>NOW SPINNING</span>
              <span className="text-[#C9A227] font-semibold">{currentRecord.year}</span>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white leading-tight">
                {currentRecord.title}
              </h3>
              <p className="text-xs text-[#D8D2C5] mt-0.5">{currentRecord.artist}</p>
            </div>

            {/* Needle Drop Primary Action Button */}
            <button
              onClick={handleNeedleToggle}
              className={`w-full h-12 rounded-full text-xs font-semibold flex items-center justify-center gap-2.5 transition-all shadow-lg active:scale-98 ${
                needleDropped
                  ? "bg-[#DC2626] hover:bg-[#B91C1C] text-white"
                  : "bg-[#C9A227] hover:bg-[#B38F1E] text-black font-bold"
              }`}
            >
              <Disc className={`w-4 h-4 ${needleDropped ? "animate-spin" : ""}`} />
              <span>
                {needleDropped ? "LIFT TONEARM (PAUSE)" : "DROP NEEDLE ON GROOVE"}
              </span>
            </button>
          </div>

          {/* Record Crate: Select Vinyl */}
          <div className="space-y-2">
            <span className="text-[11px] font-semibold text-[#8C8270] uppercase tracking-wider block">
              Flip Through Vinyl Crate
            </span>
            <div className="space-y-1.5">
              {VINYL_LIBRARY.map((rec, i) => (
                <button
                  key={i}
                  onClick={() => selectRecord(i)}
                  className={`w-full p-2.5 rounded-xl text-left text-xs transition-colors flex items-center justify-between border ${
                    selectedRecordIndex === i
                      ? "bg-white/10 border-[#C9A227] text-white"
                      : "bg-[#221F1C]/60 hover:bg-[#221F1C] border-transparent text-[#A39E93]"
                  }`}
                >
                  <div className="truncate">
                    <p className="font-medium text-white truncate">{rec.title}</p>
                    <p className="text-[10px] text-[#A39E93] truncate">{rec.artist}</p>
                  </div>
                  <span className="text-[10px] text-[#C9A227] shrink-0 ml-2 font-mono">
                    {selectedRecordIndex === i ? "ON PLATTER" : "LOAD"}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Turntable Product Link & Cart CTA */}
          <div className="pt-2 flex items-center gap-3">
            <Link
              href={`/product/${activeTurntable.slug}`}
              className="flex-1 h-10 px-4 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors border border-white/10"
            >
              <span>View {activeTurntable.name} Specs</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <button
              onClick={() => {
                soundLab.triggerHaptic([20, 40, 20]);
                const price = activeTurntable.price_discounted || activeTurntable.price_mrp;
                addItem({
                  productId: activeTurntable.id,
                  name: activeTurntable.name,
                  price: price,
                  image: activeTurntable.main_image_url || undefined,
                });
                toast.success(`${activeTurntable.name} added to your cart!`);
              }}
              className="h-10 px-4 rounded-full bg-[#111111] hover:bg-black text-white text-xs font-medium flex items-center gap-1.5 border border-[#C9A227]/40 shadow-sm"
              title={`Add ${activeTurntable.name} to Cart`}
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#C9A227]" />
              <span>
                Add to Cart ({formatINR(activeTurntable.price_discounted || activeTurntable.price_mrp)})
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
