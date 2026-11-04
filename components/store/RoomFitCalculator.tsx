"use client";

import React, { useState } from "react";
import { Sliders, Compass, Volume2, Sparkles, CheckCircle2, AlertCircle } from "lucide-react";
import { soundLab } from "@/components/experience/SoundLabAudioEngine";

interface RoomFitCalculatorProps {
  productName: string;
  categorySlug?: string;
  subcategorySlug?: string;
}

export function RoomFitCalculator({
  productName,
  categorySlug = "speakers",
  subcategorySlug = "",
}: RoomFitCalculatorProps) {
  const [roomSize, setRoomSize] = useState(250); // sq ft

  const isTower =
    subcategorySlug.includes("tower") ||
    subcategorySlug.includes("floor") ||
    productName.toLowerCase().includes("603") ||
    productName.toLowerCase().includes("tower");

  const isSubwoofer =
    categorySlug.includes("subwoofer") ||
    productName.toLowerCase().includes("subwoofer") ||
    productName.toLowerCase().includes("svs");

  const isBookshelf =
    subcategorySlug.includes("bookshelf") ||
    productName.toLowerCase().includes("bookshelf") ||
    productName.toLowerCase().includes("meta");

  // Calculate Sound Pressure & Room Coverage
  const calculateAcousticFit = () => {
    // Distance recommendation based on room size
    const distanceMeters = Math.max(1.8, Math.min(4.2, (Math.sqrt(roomSize * 0.0929) * 0.65))).toFixed(1);

    if (isSubwoofer) {
      const pressure = roomSize > 450 ? "Balanced Sub-Bass (<30Hz)" : "Extreme Tactile Bass Pressurization";
      const verdict =
        roomSize > 500
          ? "Large Volume: For open architectures above 500 sq ft, dual subwoofers are recommended for uniform room standing-wave cancellation."
          : "Ideal Match: Effortlessly pressurizes this space with deep 20Hz organ and kick-drum authority.";
      return { spl: "104 dB SPL", distanceMeters, status: "Ideal Room Fit", verdict, isOptimal: true };
    }

    if (isTower) {
      if (roomSize < 160) {
        return {
          spl: "102 dB SPL (Massive)",
          distanceMeters,
          status: "High Power Headroom",
          verdict:
            "High Output: Ensure at least 40cm clearance from rear walls or decouple with floor spikes to prevent boundary bass bloat in compact rooms.",
          isOptimal: true,
        };
      }
      return {
        spl: "98 dB SPL (Concert Level)",
        distanceMeters,
        status: "Reference Soundstage",
        verdict:
          "Perfect Match: Delivers effortless dynamic scale, wide soundstage width, and full-bodied acoustic instrument realism.",
        isOptimal: true,
      };
    }

    if (isBookshelf) {
      if (roomSize > 350) {
        return {
          spl: "88 dB SPL (Intimate)",
          distanceMeters,
          status: "Pair with Subwoofer Recommended",
          verdict:
            "Vocal Clarity: Imaging will be surgical, but for low-end punch in spaces over 350 sq ft, we recommend pairing with a VIOLA active subwoofer.",
          isOptimal: false,
        };
      }
      return {
        spl: "94 dB SPL (Effortless)",
        distanceMeters,
        status: "Surgical Imaging Match",
        verdict:
          "Perfect Near-to-Midfield Match: Pinpoint center vocal staging and zero cabinet distortion for intimate listening.",
        isOptimal: true,
      };
    }

    // Default Amplifiers / Turntables
    return {
      spl: "Reference Current",
      distanceMeters,
      status: "High Current Delivery",
      verdict:
        "Effortless Power: High current toroidal output cleanly drives 4-8 Ohm speaker loads in rooms up to 600 sq ft with zero audible clipping.",
      isOptimal: true,
    };
  };

  const fit = calculateAcousticFit();

  return (
    <div className="p-4 rounded-2xl bg-[#F9F7F3] border border-[#EBE5DB] space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4 text-[#C9A227]" />
          <span className="text-xs font-semibold text-[#181614] uppercase tracking-wide">
            Acoustic Room-Fit Estimator
          </span>
        </div>
        <span
          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
            fit.isOptimal
              ? "bg-[#DCFCE7] text-[#15803D]"
              : "bg-[#FEF3C7] text-[#92400E]"
          }`}
        >
          {fit.status}
        </span>
      </div>

      {/* Interactive Room Size Slider */}
      <div className="space-y-1.5 pt-1">
        <div className="flex justify-between items-center text-xs">
          <span className="text-[#736E67]">Your Listening Room Size:</span>
          <span className="font-mono font-bold text-[#181614] text-xs">
            {roomSize} sq ft (~{Math.round(roomSize * 0.0929)} m²)
          </span>
        </div>
        <input
          type="range"
          min="100"
          max="650"
          step="25"
          value={roomSize}
          onChange={(e) => {
            soundLab.triggerHaptic(8);
            setRoomSize(parseInt(e.target.value));
          }}
          className="w-full accent-[#C9A227] cursor-pointer h-1.5 bg-[#E5E7EB] rounded-lg"
        />
        <div className="flex justify-between text-[10px] text-[#9CA3AF] font-mono">
          <span>100 sq ft (Den)</span>
          <span>350 sq ft (Living)</span>
          <span>650 sq ft (Hall)</span>
        </div>
      </div>

      {/* Calculated Acoustic Metrics */}
      <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
        <div className="p-2.5 rounded-xl bg-white border border-[#E5E7EB] space-y-0.5">
          <span className="text-[10px] text-[#736E67] uppercase block font-medium">Sound Pressure (SPL)</span>
          <span className="font-bold text-[#181614] text-xs">{fit.spl}</span>
        </div>
        <div className="p-2.5 rounded-xl bg-white border border-[#E5E7EB] space-y-0.5">
          <span className="text-[10px] text-[#736E67] uppercase block font-medium">Optimal Distance</span>
          <span className="font-bold text-[#181614] text-xs">{fit.distanceMeters} meters away</span>
        </div>
      </div>

      {/* Recommendation Note */}
      <p className="text-[11px] text-[#5A554E] leading-relaxed pt-0.5">
        <span className="font-semibold text-[#181614]">Acoustic Note: </span>
        {fit.verdict}
      </p>
    </div>
  );
}
