"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Volume2, Sparkles, Radio } from "lucide-react";

interface BrandItem {
  name: string;
  slug: string;
  logo_url: string | null;
}

interface HeroMotionSpeakerProps {
  brandsList: BrandItem[];
  posterImage?: string;
}

export function HeroMotionSpeaker({
  brandsList,
  posterImage = "/images/hero.jpg",
}: HeroMotionSpeakerProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  return (
    <section
      className="w-full relative overflow-hidden bg-[#0A0A0A] rounded-b-[24px] group"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* 1. MOVING VIDEO BACKGROUND WITH ACOUSTIC EXCURSION */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        {/* HTML5 Looping Speaker Motion Video */}
        <video
          autoPlay
          loop
          muted
          playsInline
          poster={posterImage}
          className={`absolute inset-0 w-full h-full object-cover object-right-center md:object-center transition-all duration-1000 ${
            isHovered ? "scale-105 opacity-80" : "scale-100 opacity-70"
          }`}
        >
          <source src="/videos/hero_speaker_motion.webm" type="video/webm" />
        </video>

        {/* Fallback Image in case video is loading */}
        <Image
          src={posterImage}
          alt="Audio speaker cone and woofer excursion"
          fill
          priority
          sizes="100vw"
          className="object-cover object-right-center -z-10 opacity-40"
        />

        {/* Acoustic Soundwave Concentric Ripple Effects centered on the woofer cone */}
        <div className="absolute right-[12%] md:right-[22%] top-1/2 -translate-y-1/2 pointer-events-none hidden sm:block">
          {/* Wave 1 */}
          <div
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold/30 transition-all ${
              isPlaying ? "animate-[soundwave_3.5s_cubic-bezier(0,0.2,0.8,1)_infinite]" : "opacity-0"
            }`}
            style={{ width: "180px", height: "180px" }}
          />
          {/* Wave 2 */}
          <div
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/20 transition-all ${
              isPlaying ? "animate-[soundwave_3.5s_cubic-bezier(0,0.2,0.8,1)_infinite_1.2s]" : "opacity-0"
            }`}
            style={{ width: "240px", height: "240px" }}
          />
          {/* Wave 3 */}
          <div
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold/15 transition-all ${
              isPlaying ? "animate-[soundwave_3.5s_cubic-bezier(0,0.2,0.8,1)_infinite_2.4s]" : "opacity-0"
            }`}
            style={{ width: "300px", height: "300px" }}
          />
        </div>

        {/* Cinematic gradient overlay matching Image 4 & Image 1 */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to right, rgba(10, 10, 10, 0.96) 0%, rgba(10, 10, 10, 0.82) 48%, rgba(10, 10, 10, 0.32) 100%)",
          }}
        />
      </div>

      {/* 2. FOREGROUND CONTENT CONTAINER */}
      <div className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-6 min-h-[420px] md:min-h-[350px] lg:min-h-[380px] flex flex-col justify-between py-6 sm:py-8">
        {/* Top Text Block: Headline, divider, subline */}
        <div className="max-w-xl md:max-w-[48%] pt-2">
          {/* Live Motion Status Pill Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md border border-white/15 rounded-full text-[11px] font-medium text-white/90 mb-3 shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#C9A227] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#C9A227]"></span>
            </span>
            <span className="tracking-wide">Sound in Motion</span>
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
              fontSize: "clamp(28px, 3.2vw, 46px)",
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
