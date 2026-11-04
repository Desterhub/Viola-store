"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Radio, Disc, Layers, Compass, Sparkles } from "lucide-react";
import { SoundLabAudition } from "@/components/experience/SoundLabAudition";
import { InteractiveTurntable } from "@/components/experience/InteractiveTurntable";
import { RigBuilder } from "@/components/experience/RigBuilder";
import { RoomAcousticVisualizer } from "@/components/experience/RoomAcousticVisualizer";
import { SoundDNAQuiz } from "@/components/experience/SoundDNAQuiz";

function ExperienceContent() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");

  const [activeTab, setActiveTab] = useState<"lab" | "turntable" | "rig" | "room" | "dna">("lab");

  useEffect(() => {
    if (tabParam === "turntable") setActiveTab("turntable");
    else if (tabParam === "rig-builder" || tabParam === "rig") setActiveTab("rig");
    else if (tabParam === "room" || tabParam === "acoustics") setActiveTab("room");
    else if (tabParam === "sound-lab" || tabParam === "lab") setActiveTab("lab");
    else if (tabParam === "dna" || tabParam === "quiz") setActiveTab("dna");
  }, [tabParam]);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
      {/* Page Title & Luxury Subtitle */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C9A227]/10 border border-[#C9A227]/30 text-[#C9A227] text-xs font-semibold uppercase tracking-widest">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Interactive Audiophile Suite</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-normal tracking-tight text-[#111111] uppercase font-serif">
          Experience Sound Before You Buy
        </h1>
        <p className="text-xs sm:text-sm text-[#6B7280] leading-relaxed">
          Step inside the VIOLA Sound Lab. Audition high-resolution acoustic harmonics, spin vinyl with an authentic needle drop, match your components with electrical synergy, configure your room's acoustic sweet spot, or discover your Sound DNA profile.
        </p>
      </div>

      {/* 5 Navigation Pill Tabs */}
      <div className="flex justify-center">
        <div className="inline-flex p-1.5 bg-[#F3F4F6] rounded-full border border-[#E5E7EB] gap-1 overflow-x-auto max-w-full">
          <button
            onClick={() => setActiveTab("lab")}
            className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full text-xs font-medium transition-all whitespace-nowrap ${
              activeTab === "lab"
                ? "bg-[#111111] text-white shadow-md font-semibold"
                : "text-[#6B7280] hover:text-[#111111]"
            }`}
          >
            <Radio className="w-3.5 h-3.5 text-[#C9A227]" />
            <span>Virtual Sound Lab</span>
          </button>

          <button
            onClick={() => setActiveTab("dna")}
            className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full text-xs font-medium transition-all whitespace-nowrap ${
              activeTab === "dna"
                ? "bg-[#111111] text-white shadow-md font-semibold"
                : "text-[#6B7280] hover:text-[#111111]"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#C9A227]" />
            <span>Sound DNA Matcher</span>
          </button>

          <button
            onClick={() => setActiveTab("turntable")}
            className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full text-xs font-medium transition-all whitespace-nowrap ${
              activeTab === "turntable"
                ? "bg-[#111111] text-white shadow-md font-semibold"
                : "text-[#6B7280] hover:text-[#111111]"
            }`}
          >
            <Disc className="w-3.5 h-3.5 text-[#C9A227]" />
            <span>Turntable Studio</span>
          </button>

          <button
            onClick={() => setActiveTab("rig")}
            className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full text-xs font-medium transition-all whitespace-nowrap ${
              activeTab === "rig"
                ? "bg-[#111111] text-white shadow-md font-semibold"
                : "text-[#6B7280] hover:text-[#111111]"
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-[#C9A227]" />
            <span>Rig Builder & Synergy</span>
          </button>

          <button
            onClick={() => setActiveTab("room")}
            className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full text-xs font-medium transition-all whitespace-nowrap ${
              activeTab === "room"
                ? "bg-[#111111] text-white shadow-md font-semibold"
                : "text-[#6B7280] hover:text-[#111111]"
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-[#C9A227]" />
            <span>Room Acoustics</span>
          </button>
        </div>
      </div>

      {/* Tab Panels */}
      <div>
        {activeTab === "lab" && <SoundLabAudition />}
        {activeTab === "dna" && (
          <SoundDNAQuiz
            onCompleteAction={(preset) => {
              setActiveTab("lab");
            }}
          />
        )}
        {activeTab === "turntable" && <InteractiveTurntable />}
        {activeTab === "rig" && <RigBuilder />}
        {activeTab === "room" && <RoomAcousticVisualizer />}
      </div>
    </div>
  );
}

export default function ExperiencePage() {
  return (
    <Suspense fallback={<div className="py-24 text-center text-xs text-[#736E67]">Loading VIOLA Sound Experience...</div>}>
      <ExperienceContent />
    </Suspense>
  );
}
