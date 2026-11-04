"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Sparkles, Info, X, Check, ShieldCheck } from "lucide-react";
import { soundLab } from "@/components/experience/SoundLabAudioEngine";

interface Hotspot {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  benefit: string;
  x: number; // percentage from left
  y: number; // percentage from top
}

export function AcousticAnatomyViewer({
  productName,
  categorySlug = "speakers",
  mainImageUrl,
}: {
  productName: string;
  categorySlug?: string;
  mainImageUrl: string;
}) {
  const [activeHotspot, setActiveHotspot] = useState<Hotspot | null>(null);

  const getHotspots = (): Hotspot[] => {
    const isTurntable = categorySlug.includes("turntable") || productName.toLowerCase().includes("turntable");
    const isAmp = categorySlug.includes("amp") || productName.toLowerCase().includes("amplifier");

    if (isTurntable) {
      return [
        {
          id: "tonearm",
          title: "Single-Piece Carbon Fiber Tonearm",
          subtitle: "Zero-Resonance Tracking Geometry",
          description: "Molded as a single rigid tube to eliminate harmonic micro-vibrations between headshell and pivot.",
          benefit: "Provides surgical groove tracking and prevents high-frequency distortion.",
          x: 75,
          y: 35,
        },
        {
          id: "cartridge",
          title: "Precision Diamond Elliptical Stylus",
          subtitle: "Micro-Groove Retrieval",
          description: "High-polish diamond profile engineered to trace both left and right stereo walls evenly.",
          benefit: "Extracts warm analog micro-details without wearing down your vinyl.",
          x: 62,
          y: 65,
        },
        {
          id: "platter",
          title: "TPE-Damped Anti-Resonant Platter",
          subtitle: "Rotational Inertia Core",
          description: "Precision-balanced platter lined with thermoplastic elastomer to absorb unwanted kinetic vibrations.",
          benefit: "Ensures dead-silent 33 ⅓ & 45 RPM rotation with near-zero wow & flutter.",
          x: 35,
          y: 48,
        },
        {
          id: "motor",
          title: "Decoupled AC Motor Suspension",
          subtitle: "Isolated Drive Engine",
          description: "Suspended on an isolated rubber sub-chassis completely separated from the tonearm mounting board.",
          benefit: "Prevents mechanical motor hum from leaking into your sensitive phono signal.",
          x: 20,
          y: 25,
        },
      ];
    }

    if (isAmp) {
      return [
        {
          id: "transformer",
          title: "Shielded Toroidal Power Supply",
          subtitle: "Instantaneous Current Reserve",
          description: "Ultra-low magnetic stray field core providing massive burst current for sudden dynamic musical crescendos.",
          benefit: "Effortless speaker driving power with zero electrical background hiss.",
          x: 30,
          y: 45,
        },
        {
          id: "hdam",
          title: "Discrete High-Speed Audio Circuitry",
          subtitle: "Ultra-Fast Slew Rate",
          description: "Replaces standard op-amps with discrete surface-mount components for lightning-fast transient response.",
          benefit: "Reproduces percussion and strings with razor-sharp attack and sweet decay.",
          x: 70,
          y: 45,
        },
        {
          id: "heatsink",
          title: "Extruded Aluminum Convection Heat Sink",
          subtitle: "Silent Passive Dissipation",
          description: "Heavy solid-metal fins dissipate thermal energy through natural convection airflow.",
          benefit: "100% silent operation — zero noisy mechanical cooling fans to ruin your quiet passages.",
          x: 50,
          y: 25,
        },
        {
          id: "terminals",
          title: "Gold-Plated 5-Way Binding Posts",
          subtitle: "Lossless Copper Interface",
          description: "Machined solid brass posts with 24k gold plating for oxidation-free speaker wire clamping.",
          benefit: "Guarantees zero signal resistance between amplifier output and your speakers.",
          x: 82,
          y: 75,
        },
      ];
    }

    // Default: Speakers / Woofers / Subwoofers
    return [
      {
        id: "tweeter",
        title: "Decoupled High-Frequency Tweeter",
        subtitle: "Non-Fatiguing Acoustic Dispersion",
        description: "Acoustically isolated in its own sealed chamber to prevent internal bass air pressure from distorting highs.",
        benefit: "Silky, airy highs up to 28 kHz that stay crystal-clear at high listening volumes.",
        x: 50,
        y: 22,
      },
      {
        id: "midrange",
        title: "Continuum™ Fiber Mid-Bass Cone",
        subtitle: "Linear Piston Motion",
        description: "Woven composite structure avoiding abrupt transition from piston behavior to cone breakup modes.",
        benefit: "Pure, open vocal transparency that makes singer voices sound live in your room.",
        x: 50,
        y: 48,
      },
      {
        id: "bass-cone",
        title: "Long-Throw Sub-Bass Driver",
        subtitle: "High Magnetic Excursion",
        description: "Oversized motor magnet and rubber surround enabling deep linear travel without bottoming out.",
        benefit: "Authoritative low-end punch that pressurizes your room without boomy resonance.",
        x: 50,
        y: 74,
      },
      {
        id: "port",
        title: "Flowport™ Anti-Turbulence Bass Reflex",
        subtitle: "Aerodynamic Low-Noise Port",
        description: "Dimpled golf-ball pattern smooths airflow boundary layers entering and exiting the acoustic enclosure.",
        benefit: "Eliminates distracting air chuffing and wind noise during heavy bass notes.",
        x: 80,
        y: 82,
      },
    ];
  };

  const hotspots = getHotspots();

  return (
    <div className="relative w-full aspect-square bg-[#F3F4F6] rounded-2xl flex items-center justify-center p-8 overflow-hidden select-none">
      {/* Product Image */}
      <Image
        src={mainImageUrl}
        alt={productName}
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 550px"
        className="object-contain p-4 transition-transform duration-500 ease-out"
      />

      {/* Subtle Blueprint Mesh Overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(#C9A227_1px,transparent_1px)] [background-size:24px_24px] opacity-15 pointer-events-none" />

      {/* Hotspot Pins */}
      {hotspots.map((spot) => {
        const isActive = activeHotspot?.id === spot.id;
        return (
          <button
            key={spot.id}
            onClick={() => {
              soundLab.triggerHaptic(14);
              setActiveHotspot(isActive ? null : spot);
            }}
            style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 group transition-transform ${
              isActive ? "scale-125 z-30" : "hover:scale-115"
            }`}
            title={`Inspect ${spot.title}`}
          >
            {/* Pulsing ring */}
            <span className="absolute -inset-2 rounded-full bg-[#C9A227]/30 animate-ping pointer-events-none" />
            <div
              className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shadow-lg transition-colors ${
                isActive
                  ? "bg-[#181614] border-[#C9A227] text-[#E5C158]"
                  : "bg-[#C9A227] border-white text-black"
              }`}
            >
              <span className="text-[10px] font-bold">+</span>
            </div>
          </button>
        );
      })}

      {/* Interactive Micro-Detail Popover */}
      {activeHotspot && (
        <div className="absolute bottom-4 left-4 right-4 z-30 bg-[#181614]/95 backdrop-blur-md rounded-2xl p-4 border border-[#C9A227]/40 text-white shadow-2xl animate-slideUp">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#C9A227]" />
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#E5C158]">
                  {activeHotspot.subtitle}
                </span>
              </div>
              <h4 className="text-sm font-semibold text-white mt-0.5">
                {activeHotspot.title}
              </h4>
            </div>

            <button
              onClick={() => setActiveHotspot(null)}
              className="p-1 rounded-full text-white/50 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-[#D8D2C5] mt-2 leading-relaxed">
            {activeHotspot.description}
          </p>

          <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center gap-1.5 text-[11px] text-[#E5C158]">
            <Check className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
            <span>{activeHotspot.benefit}</span>
          </div>
        </div>
      )}
    </div>
  );
}
