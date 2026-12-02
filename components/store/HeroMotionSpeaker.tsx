"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";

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
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-slide to next speaker smoothly every 4.2 seconds
  useEffect(() => {
    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % HERO_SPEAKERS.length);
    }, 4200);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const currentSpeaker = HERO_SPEAKERS[currentIndex];

  return (
    <section className="w-full relative overflow-hidden bg-[#0A0A0A] rounded-b-[24px] select-none">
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
      <div className="relative z-30 w-full max-w-[1280px] mx-auto px-4 sm:px-6 min-h-[250px] sm:h-[270px] md:h-[280px] lg:h-[300px] flex flex-col justify-between py-4 sm:py-5">
        {/* Top Text Block */}
        <div className="w-full max-w-xl md:max-w-[52%]">
          <h1
            className="text-white uppercase font-light tracking-[0.12em] leading-[1.08]"
            style={{
              fontFamily: "var(--font-poppins)",
              fontSize: "clamp(22px, 2.5vw, 36px)",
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
          <div className="w-[34px] h-[2px] bg-[#C9A227] rounded-full my-1.5 sm:my-2" />

          <p className="text-[12px] sm:text-[13px] text-white/80 font-normal tracking-wide max-w-md leading-snug line-clamp-2">
            Curated Masterpieces. Acoustic Architecture for Every Space. Experience live transducer dynamics.
          </p>
        </div>

        {/* Bottom of Hero: Continuous Right-to-Left Brand Marquee and View all Brands CTA */}
        <div className="w-full min-w-0 pt-2 sm:pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 sm:gap-3 mt-1.5 sm:mt-2">
          <div
            className="flex-1 w-0 min-w-0 overflow-hidden relative py-0.5 group"
            style={{
              WebkitMaskImage:
                "linear-gradient(to right, transparent 0%, black 4%, black 96%, transparent 100%)",
              maskImage:
                "linear-gradient(to right, transparent 0%, black 4%, black 96%, transparent 100%)",
            }}
          >
            <div className="flex w-max items-center animate-brand-marquee group-hover:[animation-play-state:paused]">
              {[0, 1].map((copyIdx) => (
                <div
                  key={copyIdx}
                  aria-hidden={copyIdx === 1}
                  className="flex shrink-0 items-center gap-6 sm:gap-9 pr-6 sm:pr-9"
                >
                  {brandsList.map((brand) => (
                    <Link
                      key={`${copyIdx}-${brand.slug}`}
                      href={`/shop?brand=${brand.slug}`}
                      tabIndex={copyIdx === 1 ? -1 : undefined}
                      className="shrink-0 flex items-center"
                    >
                      {brand.logo_url ? (
                        <Image
                          src={brand.logo_url}
                          alt={brand.name}
                          width={70}
                          height={18}
                          className="h-[16px] sm:h-[18px] w-auto object-contain grayscale brightness-0 invert opacity-85 hover:opacity-100 transition-opacity"
                        />
                      ) : (
                        <span className="text-[11px] sm:text-[12px] font-medium uppercase tracking-[0.08em] text-white/90 hover:text-white transition-colors whitespace-nowrap">
                          {brand.name}
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* White pill "View all Brands →" */}
          <div className="shrink-0 pl-1.5">
            <Link href="/brands">
              <button className="h-7 sm:h-8 px-3 sm:px-4 bg-white text-[#181614] hover:bg-[#F9F7F3] rounded-full text-[11px] sm:text-xs font-medium inline-flex items-center gap-1.5 transition-all shadow-sm hover:scale-[1.02] whitespace-nowrap">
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
