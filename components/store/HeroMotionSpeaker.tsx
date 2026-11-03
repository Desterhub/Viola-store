"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Sliders, Volume2, Sparkles, Layers } from "lucide-react";

interface BrandItem {
  name: string;
  slug: string;
  logo_url: string | null;
}

interface HeroMotionSpeakerProps {
  brandsList: BrandItem[];
  posterImage?: string;
}

// 5 Distinct Luxury Speakers for the sliding motion showcase
const HERO_SPEAKERS = [
  {
    id: "flagship-towers",
    title: "Flagship Monolithic Towers",
    category: "Floor-Standing Hi-Fi",
    tagline: "Ultra-excursion floor-standing acoustic architecture",
    image: "/images/hero/speaker_towers.jpg",
    specs: "3-Way Multi-Driver • Dual 8\" Carbon Drivers",
  },
  {
    id: "reference-bookshelf",
    title: "Precision Bookshelf Monitors",
    category: "Near-Field Reference",
    tagline: "Champagne gold acoustic waveguides on steel decoupling stands",
    image: "/images/hero/speaker_bookshelf.jpg",
    specs: "Beryllium Waveguide • Zero Coloration",
  },
  {
    id: "active-subwoofer",
    title: "High-Excursion Powered Subwoofer",
    category: "Sub-Bass Velocity",
    tagline: "Deep sub-harmonic pressurized air displacement with active meter",
    image: "/images/hero/speaker_subwoofer.jpg",
    specs: "1000W RMS Class-D • 18Hz Seismic Tuning",
  },
  {
    id: "tractrix-horn",
    title: "Cerametallic Tractrix Horn",
    category: "High-Efficiency Loudspeaker",
    tagline: "Spun-copper metallic cone with controlled 90° acoustic directivity",
    image: "/images/hero/speaker_horn.jpg",
    specs: "Spun-Copper Diaphragm • Tractrix® Directivity",
  },
  {
    id: "diamond-tweeter",
    title: "Decoupled Diamond Dome",
    category: "Solid-Body Transducer",
    tagline: "Milled aluminum resonance housing with synthetic diamond dome",
    image: "/images/hero/speaker_tweeter.jpg",
    specs: "Diamond Dome • Nautilus Tapering Tube",
  },
];

export function HeroMotionSpeaker({
  brandsList,
  posterImage = "/images/hero.jpg",
}: HeroMotionSpeakerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [direction, setDirection] = useState<"next" | "prev">("next");
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-slide to next speaker every 4.8 seconds
  useEffect(() => {
    if (isPaused) return;

    timerRef.current = setInterval(() => {
      setDirection("next");
      setCurrentIndex((prev) => (prev + 1) % HERO_SPEAKERS.length);
    }, 4800);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPaused]);

  const handlePrev = () => {
    setDirection("prev");
    setCurrentIndex((prev) => (prev === 0 ? HERO_SPEAKERS.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setDirection("next");
    setCurrentIndex((prev) => (prev + 1) % HERO_SPEAKERS.length);
  };

  const currentSpeaker = HERO_SPEAKERS[currentIndex];

  return (
    <section
      className="w-full relative overflow-hidden bg-[#0A0A0A] rounded-b-[24px] group select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* 1. SLIDING MULTI-SPEAKER MOTION BACKGROUND */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        {HERO_SPEAKERS.map((speaker, index) => {
          const isActive = index === currentIndex;
          const isPrev =
            index === (currentIndex === 0 ? HERO_SPEAKERS.length - 1 : currentIndex - 1);

          return (
            <div
              key={speaker.id}
              className={`absolute inset-0 transition-all duration-1000 ease-out ${
                isActive
                  ? "opacity-100 scale-100 translate-x-0 z-10"
                  : isPrev
                  ? "opacity-0 scale-105 -translate-x-12 z-0"
                  : "opacity-0 scale-95 translate-x-12 z-0"
              }`}
            >
              <Image
                src={speaker.image}
                alt={speaker.title}
                fill
                priority={index === 0}
                sizes="100vw"
                style={{ transitionDuration: "6000ms" }}
                className={`object-cover object-right-center md:object-center transition-transform ease-out ${
                  isActive ? "scale-105" : "scale-100"
                }`}
              />

              {/* Dynamic Soundwave Concentric Ripple for each active speaker */}
              {isActive && (
                <div className="absolute right-[10%] md:right-[20%] top-1/2 -translate-y-1/2 pointer-events-none hidden sm:block">
                  <div
                    className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold/40 animate-[soundwave_3.6s_cubic-bezier(0,0.2,0.8,1)_infinite]"
                    style={{ width: "200px", height: "200px" }}
                  />
                  <div
                    className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/20 animate-[soundwave_3.6s_cubic-bezier(0,0.2,0.8,1)_infinite_1.2s]"
                    style={{ width: "280px", height: "280px" }}
                  />
                  <div
                    className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold/20 animate-[soundwave_3.6s_cubic-bezier(0,0.2,0.8,1)_infinite_2.4s]"
                    style={{ width: "360px", height: "360px" }}
                  />
                </div>
              )}
            </div>
          );
        })}

        {/* Cinematic gradient overlay ensuring 100% typography contrast across desktop and mobile */}
        <div
          className="absolute inset-0 z-20 pointer-events-none"
          style={{
            background:
              "linear-gradient(to right, rgba(10, 10, 10, 0.96) 0%, rgba(10, 10, 10, 0.85) 45%, rgba(10, 10, 10, 0.35) 100%)",
          }}
        />
        {/* Additional mobile-specific bottom-to-top gradient */}
        <div className="absolute inset-0 z-20 pointer-events-none md:hidden bg-gradient-to-t from-[#0A0A0A] via-transparent to-[#0A0A0A]/60" />
      </div>

      {/* 2. FOREGROUND CONTENT CONTAINER */}
      <div className="relative z-30 max-w-[1280px] mx-auto px-4 sm:px-6 min-h-[460px] md:min-h-[380px] lg:min-h-[420px] flex flex-col justify-between py-6 sm:py-8">
        {/* Top Text Block */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 pt-2">
          <div className="max-w-xl md:max-w-[50%]">
            {/* Live Motion Status Pill Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md border border-white/15 rounded-full text-[11px] font-medium text-white/90 mb-3 shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#C9A227] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#C9A227]"></span>
              </span>
              <span className="tracking-wide">Dynamic Speaker Showcase</span>
              <span className="text-white/40">•</span>
              {/* Equalizer animation */}
              <div className="flex items-end gap-[2px] h-3">
                <span className="w-[2px] bg-[#C9A227] rounded-full animate-[equalizer_0.9s_ease-in-out_infinite]" />
                <span className="w-[2px] bg-[#C9A227] rounded-full animate-[equalizer_1.4s_ease-in-out_infinite_0.2s]" />
                <span className="w-[2px] bg-[#C9A227] rounded-full animate-[equalizer_0.7s_ease-in-out_infinite_0.4s]" />
                <span className="w-[2px] bg-[#C9A227] rounded-full animate-[equalizer_1.1s_ease-in-out_infinite_0.1s]" />
              </div>
            </div>

            <h1
              className="text-white uppercase font-light tracking-[0.12em] leading-[1.12]"
              style={{
                fontFamily: "var(--font-poppins)",
                fontSize: "clamp(28px, 3.2vw, 48px)",
                fontWeight: 300,
              }}
            >
              Sound
              <br />
              That Lives
              <br />
              With You
            </h1>

            {/* Short gold divider */}
            <div className="w-[44px] h-[2px] bg-[#C9A227] rounded-full my-3" />

            <p className="text-[13px] sm:text-[14px] text-white/80 font-normal tracking-wide max-w-md leading-relaxed">
              Curated Masterpieces. Acoustic Architecture for Every Space. Experience live transducer dynamics.
            </p>
          </div>

          {/* Current Speaker Info Tag (Floating on Desktop & Mobile) */}
          <div className="flex flex-col items-start md:items-end justify-between self-start md:self-auto gap-3">
            <div className="bg-black/55 backdrop-blur-md border border-white/20 rounded-2xl p-3.5 sm:p-4 text-white max-w-[280px] shadow-lg">
              <div className="flex items-center justify-between gap-3 text-[10px] text-gold font-semibold uppercase tracking-wider mb-1">
                <span>{currentSpeaker.category}</span>
                <span className="text-white/60">
                  0{currentIndex + 1} / 0{HERO_SPEAKERS.length}
                </span>
              </div>
              <h4 className="text-sm font-medium text-white tracking-tight line-clamp-1">
                {currentSpeaker.title}
              </h4>
              <p className="text-[11px] text-white/70 line-clamp-1 mt-0.5">
                {currentSpeaker.specs}
              </p>

              {/* Speaker Slider Navigation Arrows & Dot Indicators */}
              <div className="flex items-center justify-between pt-3 mt-2.5 border-t border-white/10">
                <div className="flex items-center gap-1.5">
                  {HERO_SPEAKERS.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentIndex(i)}
                      aria-label={`Go to speaker ${i + 1}`}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        i === currentIndex ? "w-6 bg-gold" : "w-2 bg-white/30 hover:bg-white/60"
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={handlePrev}
                    aria-label="Previous speaker"
                    className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center text-white transition-colors"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={handleNext}
                    aria-label="Next speaker"
                    className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center text-white transition-colors"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom of Hero: Brand Logos Row and View all Brands CTA */}
        <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-4 mt-6">
          <div className="flex items-center gap-6 sm:gap-8 overflow-x-auto no-scrollbar py-1">
            {brandsList.map((brand) => (
              <div key={brand.slug} className="shrink-0 flex items-center">
                {brand.logo_url ? (
                  <Image
                    src={brand.logo_url}
                    alt={brand.name}
                    width={80}
                    height={20}
                    className="h-[18px] sm:h-[20px] w-auto object-contain grayscale brightness-0 invert opacity-85 hover:opacity-100 transition-opacity"
                  />
                ) : (
                  <span className="text-[12px] sm:text-[13px] font-medium uppercase tracking-[0.08em] text-white/90 hover:text-white transition-colors whitespace-nowrap">
                    {brand.name}
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* White pill "View all Brands →" */}
          <div className="shrink-0 pl-2">
            <Link href="/brands">
              <button className="h-8 px-4 bg-white text-[#181614] hover:bg-[#F9F7F3] rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-all shadow-sm hover:scale-[1.02] whitespace-nowrap">
                <span>View all Brands</span>
                <span className="text-sm">→</span>
              </button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
