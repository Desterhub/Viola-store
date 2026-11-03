import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Package,
  Tag,
  Users,
  Truck,
  Compass,
  Sliders,
  Sparkles,
  Maximize2,
  Volume2,
  Disc3,
  Layers,
  ShieldCheck,
  CheckCircle2,
  Radio,
  Disc,
} from "lucide-react";
import { getAudioCategoryIcon } from "@/components/common/AudioIcons";
import { createClient } from "@/lib/supabase/server";
import { HeroMotionSpeaker } from "@/components/store/HeroMotionSpeaker";

// Fallback monochrome brands matching Image 1
const HOME_BRANDS = [
  { name: "B&O", slug: "bang-olufsen", logo_url: null },
  { name: "KEF", slug: "kef", logo_url: null },
  { name: "Marantz", slug: "marantz", logo_url: null },
  { name: "Denon", slug: "denon", logo_url: null },
  { name: "Sony", slug: "sony", logo_url: null },
  { name: "Technics", slug: "technics", logo_url: null },
  { name: "Audio-Technica", slug: "audio-technica", logo_url: null },
  { name: "JBL", slug: "jbl", logo_url: null },
  { name: "Yamaha", slug: "yamaha", logo_url: null },
  { name: "Klipsch", slug: "klipsch", logo_url: null },
  { name: "Pro-Ject", slug: "pro-ject", logo_url: null },
];

const CATEGORIES_DATA = [
  { name: "Amplifiers", slug: "amplifiers", icon_key: "amplifier", isFirst: true },
  { name: "Turntables", slug: "turntables", icon_key: "turntable", isFirst: false },
  { name: "Speakers", slug: "speakers", icon_key: "speaker", isFirst: false },
  { name: "Woofers", slug: "woofers", icon_key: "woofer", isFirst: false },
  { name: "Subwoofers", slug: "subwoofers", icon_key: "subwoofer", isFirst: false },
];

// Curated living spaces showing where products live, how they are placed, and acoustic synergy
const LISTENING_SPACES = [
  {
    id: "living-room",
    title: "The Living Room Sanctuary",
    tagline: "Expansive soundstage tailored for open-concept architecture.",
    placement: "Position floor-standing towers 2.5m–3.5m apart, toed-in 10° toward your listening seat. Decouple with floor spikes.",
    recommendedGear: "Floor-Standing Towers + Integrated Amplifiers",
    roomSize: "300 – 650 sq ft",
    synergy: "Concert Dynamics & Film Immersion",
    categorySlug: "speakers",
    filterParam: "sub=floor-standing-tower",
    icon: Volume2,
    image: "/images/spaces/living_room.jpg",
  },
  {
    id: "analog-den",
    title: "The Analog Listening Den",
    tagline: "Dedicated acoustic intimacy and warm analog vinyl rituals.",
    placement: "Isolate turntable on a rigid, vibration-damped console away from speaker bass ports. Pair with pure tube amplification.",
    recommendedGear: "Belt-Drive Turntables + Tube Pre-Amps",
    roomSize: "150 – 350 sq ft",
    synergy: "Rich Midrange Warmth & Micro-Detail",
    categorySlug: "turntables",
    filterParam: "sub=belt-drive",
    icon: Disc3,
    image: "/images/spaces/analog_den.jpg",
  },
  {
    id: "executive-studio",
    title: "The Modern Acoustic Studio",
    tagline: "Near-field precision and surgical imaging for creative workspaces.",
    placement: "Place reference bookshelf monitors at ear level on isolation pads, keeping them 40cm away from boundary walls.",
    recommendedGear: "Reference Bookshelf Monitors + DACs",
    roomSize: "100 – 250 sq ft",
    synergy: "Zero Coloration & Vocal Clarity",
    categorySlug: "speakers",
    filterParam: "sub=bookshelf",
    icon: Sliders,
    image: "/images/spaces/acoustic_studio.jpg",
  },
  {
    id: "architectural-oasis",
    title: "Architectural & Outdoor Oasis",
    tagline: "Seamless acoustic dispersion without intrusive footprints.",
    placement: "Recess coaxial drivers flush into ceiling bays for uniform 360° coverage; mount weather-sealed speakers under patio eaves.",
    recommendedGear: "In-Ceiling Woofers + All-Weather Speakers",
    roomSize: "Indoor / Outdoor Multi-Zone",
    synergy: "Invisible Architecture & Weatherproof Hi-Fi",
    categorySlug: "woofers",
    filterParam: "sub=component-woofers",
    icon: Layers,
    image: "/images/spaces/outdoor_oasis.jpg",
  },
];

// Brand Heritage stories with engineering principles
const BRAND_STORIES = [
  {
    name: "Bowers & Wilkins",
    origin: "Worthing, England • Est. 1966",
    philosophy: "The best loudspeaker isn't the one that adds the most, but the one that loses the least.",
    signature: "Continuum™ Cone & Decoupled Double Dome Tweeters",
    badge: "Abbey Road Studios Choice",
    brandSlug: "bowers-wilkins",
    image: "/images/brands/bw_tweeter.jpg",
  },
  {
    name: "KEF",
    origin: "Maidstone, England • Est. 1961",
    philosophy: "Sound so natural you can almost reach out and touch it.",
    signature: "Uni-Q® Point-Source Coaxial Driver Array",
    badge: "Pioneering British Acoustic Science",
    brandSlug: "kef",
    image: "/images/brands/kef_driver.jpg",
  },
  {
    name: "Marantz",
    origin: "New York / Japan • Est. 1953",
    philosophy: "Because music matters — reproduced with artisan warmth and organic dynamic soul.",
    signature: "Discrete HDAM Circuitry & Toroidal Power Supply",
    badge: "70 Years of Musicality",
    brandSlug: "marantz",
    image: "/images/brands/marantz_amp.jpg",
  },
  {
    name: "Pro-Ject Audio Systems",
    origin: "Mistelbach, Austria • Est. 1991",
    philosophy: "Pure analog playback free from superfluous electronic interference.",
    signature: "Single-Piece Carbon Fiber Tonearms & Anti-Resonant Platters",
    badge: "European Analog Purism",
    brandSlug: "pro-ject",
    image: "/images/brands/project_turntable.jpg",
  },
  {
    name: "Klipsch",
    origin: "Hope, Arkansas, USA • Est. 1946",
    philosophy: "High efficiency, low distortion, and controlled directivity for live concert power.",
    signature: "Silicon Composite Hybrid Tractrix® Horns",
    badge: "Legendary American Dynamics",
    brandSlug: "klipsch",
    image: "/images/brands/klipsch_horn.jpg",
  },
];

export default async function HomePage() {
  const supabase = await createClient();

  let brandsList = HOME_BRANDS;
  let heroBannerImage = "/images/hero.jpg";
  let lifestyleImage = "/images/lifestyle.jpg";

  try {
    const { data: dbBrands } = await supabase
      .from("brands")
      .select("name, slug, logo_url")
      .eq("show_on_home", true)
      .order("sort_order");
    if (dbBrands && dbBrands.length > 0) {
      brandsList = dbBrands;
    }

    const { data: heroContent } = await supabase
      .from("site_content")
      .select("content")
      .eq("key", "hero")
      .maybeSingle();

    if (heroContent?.content?.banner_image) {
      heroBannerImage = heroContent.content.banner_image;
    }

    const { data: splitContent } = await supabase
      .from("site_content")
      .select("content")
      .eq("key", "split_section")
      .maybeSingle();

    if (splitContent?.content?.lifestyle_image) {
      lifestyleImage = splitContent.content.lifestyle_image;
    }
  } catch {
    // Graceful fallback
  }

  return (
    <div className="space-y-12 sm:space-y-16 pb-20">
      {/* 1. HERO SECTION - Full-width, moving speaker loop video + acoustic excursion motion */}
      <HeroMotionSpeaker brandsList={brandsList} posterImage={heroBannerImage} />

      {/* 2. SHOP BY CATEGORY - 5 Warm Alabaster Tiles */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="section-heading-wrapper mb-6">
          <h2 className="text-[24px] font-medium text-[#181614] tracking-tight text-center">
            Explore by Acoustic Category
          </h2>
          <div className="w-[40px] h-[2px] bg-gold rounded-full mt-2" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {CATEGORIES_DATA.map((cat) => (
            <Link
              key={cat.slug}
              href={`/shop/${cat.slug}`}
              className={`group bg-[#F9F7F3] rounded-2xl h-[118px] sm:h-[126px] p-4 flex flex-col items-center justify-center text-center transition-all duration-200 hover:border-gold hover:bg-[#F3EFE7] hover:shadow-subtle ${
                cat.isFirst ? "border border-gold" : "border border-[#EBE5DB]"
              }`}
            >
              <div className="text-[#181614] group-hover:scale-105 transition-transform duration-200 mb-2">
                {getAudioCategoryIcon(cat.icon_key, "w-[50px] h-[50px]")}
              </div>
              <span className="text-[14px] sm:text-[15px] font-normal text-[#181614] tracking-tight">
                {cat.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 2.5 INTERACTIVE AUDIO SUITE - Virtual Sound Lab, Turntable, Rig Builder & Room */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="bg-[#181614] rounded-3xl p-6 sm:p-10 border border-[#2D2822] shadow-2xl text-white space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-white/10">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C9A227]/20 border border-[#C9A227]/40 text-[#E5C158] text-[10px] font-bold uppercase tracking-widest">
                <Sparkles className="w-3.5 h-3.5 text-[#C9A227]" />
                <span>VIOLA Interactive Sound Lab</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-normal tracking-tight text-white uppercase font-serif">
                Experience Sound Before You Buy
              </h2>
              <p className="text-xs sm:text-sm text-[#A39E93] leading-relaxed">
                Step inside our virtual audition lounge. Test real acoustic DSP harmonic coloration, spin vinyl with an authentic mechanical needle drop, calculate electrical synergy for your audio stack, and map your room's stereo sweet spot.
              </p>
            </div>

            <Link
              href="/experience"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#C9A227] hover:bg-[#B38F1E] text-black font-semibold text-xs rounded-full transition-all shadow-lg active:scale-98 shrink-0"
            >
              <span>ENTER THE SOUND LAB</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Virtual Sound Lab */}
            <Link
              href="/experience?tab=lab"
              className="group bg-[#221F1C] hover:bg-[#282522] p-5 rounded-2xl border border-[#3A352F] hover:border-[#C9A227]/50 transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#C9A227]/15 border border-[#C9A227]/30 flex items-center justify-center text-[#C9A227] group-hover:scale-110 transition-transform">
                  <Radio className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white group-hover:text-[#E5C158] transition-colors">
                    Acoustic DSP Audition
                  </h3>
                  <p className="text-[11px] text-[#A39E93] leading-relaxed mt-1">
                    Toggle vacuum tube vs solid-state warmth, test bookshelf vs tower soundstages, and monitor dual analog VU meters.
                  </p>
                </div>
              </div>
              <span className="text-[11px] text-[#C9A227] font-semibold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                <span>Start Audition</span>
                <span>→</span>
              </span>
            </Link>

            {/* Card 2: Turntable Studio */}
            <Link
              href="/experience?tab=turntable"
              className="group bg-[#221F1C] hover:bg-[#282522] p-5 rounded-2xl border border-[#3A352F] hover:border-[#C9A227]/50 transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#C9A227]/15 border border-[#C9A227]/30 flex items-center justify-center text-[#C9A227] group-hover:scale-110 transition-transform">
                  <Disc className="w-5 h-5 group-hover:rotate-45 transition-transform" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white group-hover:text-[#E5C158] transition-colors">
                    Vinyl Needle Drop Studio
                  </h3>
                  <p className="text-[11px] text-[#A39E93] leading-relaxed mt-1">
                    Operate authentic 33 ⅓ & 45 RPM platter rotations, drop the tonearm with tactile click physics, and hear vinyl surface crackle.
                  </p>
                </div>
              </div>
              <span className="text-[11px] text-[#C9A227] font-semibold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                <span>Spin Vinyl</span>
                <span>→</span>
              </span>
            </Link>

            {/* Card 3: Rig Builder */}
            <Link
              href="/experience?tab=rig-builder"
              className="group bg-[#221F1C] hover:bg-[#282522] p-5 rounded-2xl border border-[#3A352F] hover:border-[#C9A227]/50 transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#C9A227]/15 border border-[#C9A227]/30 flex items-center justify-center text-[#C9A227] group-hover:scale-110 transition-transform">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white group-hover:text-[#E5C158] transition-colors">
                    System Synergy Matcher
                  </h3>
                  <p className="text-[11px] text-[#A39E93] leading-relaxed mt-1">
                    Direct database integration matching amplifiers, turntables, and speakers with impedance compatibility and 1-click cart bundles.
                  </p>
                </div>
              </div>
              <span className="text-[11px] text-[#C9A227] font-semibold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                <span>Build Hi-Fi Stack</span>
                <span>→</span>
              </span>
            </Link>

            {/* Card 4: Room Acoustics */}
            <Link
              href="/experience?tab=room"
              className="group bg-[#221F1C] hover:bg-[#282522] p-5 rounded-2xl border border-[#3A352F] hover:border-[#C9A227]/50 transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#C9A227]/15 border border-[#C9A227]/30 flex items-center justify-center text-[#C9A227] group-hover:scale-110 transition-transform">
                  <Compass className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white group-hover:text-[#E5C158] transition-colors">
                    Room Sweet Spot Visualizer
                  </h3>
                  <p className="text-[11px] text-[#A39E93] leading-relaxed mt-1">
                    Calculate equilateral acoustic imaging, test corner subwoofer boundary loading, and preview real matching speakers for your room.
                  </p>
                </div>
              </div>
              <span className="text-[11px] text-[#C9A227] font-semibold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                <span>Map Acoustics</span>
                <span>→</span>
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* 3. SOUND IN YOUR SPACE - Spatial & Placement Architecture with Visual Rooms */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="section-heading-wrapper mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF6EB] text-[#8C6D14] border border-[#E8DCB5] rounded-full text-xs font-medium mb-2">
            <Compass className="w-3.5 h-3.5" />
            <span>Acoustic Placement Guide</span>
          </div>
          <h2 className="text-[26px] sm:text-[28px] font-medium text-[#181614] tracking-tight text-center">
            Sound In Your Space
          </h2>
          <div className="w-[40px] h-[2px] bg-gold rounded-full mt-2" />
          <p className="text-xs sm:text-sm text-[#736E67] max-w-lg text-center mt-2">
            Every room possesses its own resonant signature. Discover where audio components thrive and how to position them for holographic fidelity.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {LISTENING_SPACES.map((space) => {
            const Icon = space.icon;
            return (
              <div
                key={space.id}
                className="group bg-[#F9F7F3] rounded-2xl overflow-hidden border border-[#EBE5DB] flex flex-col justify-between hover:border-[#D8D0C0] hover:shadow-subtle transition-all duration-300"
              >
                <div>
                  {/* Compact Visual Space Image Header */}
                  <div className="relative h-28 sm:h-36 w-full overflow-hidden bg-[#181614]">
                    <Image
                      src={space.image}
                      alt={space.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 600px"
                      className="object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

                    {/* Floating Badges */}
                    <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between">
                      <div className="w-7 h-7 rounded-lg bg-black/40 backdrop-blur-md border border-white/20 flex items-center justify-center text-white">
                        <Icon className="w-3.5 h-3.5 text-gold" strokeWidth={1.5} />
                      </div>
                      <span className="px-2 py-0.5 bg-black/55 backdrop-blur-md text-white/95 border border-white/20 rounded-full text-[10px] font-medium tracking-wide">
                        {space.roomSize}
                      </span>
                    </div>

                    {/* Bottom Title on Image */}
                    <div className="absolute bottom-2.5 left-2.5 right-2.5">
                      <h3 className="text-sm sm:text-base font-medium text-white drop-shadow-sm">
                        {space.title}
                      </h3>
                      <p className="text-[10px] sm:text-[11px] text-white/80 line-clamp-1 mt-0.5 font-light">
                        {space.tagline}
                      </p>
                    </div>
                  </div>

                  {/* Structured Specifications & Placement Guide */}
                  <div className="p-3.5 sm:p-4">
                    <div className="space-y-2 text-xs text-[#181614]">
                      <div className="flex items-start gap-2">
                        <Sliders className="w-3.5 h-3.5 text-gold shrink-0 mt-0.5" strokeWidth={1.5} />
                        <div>
                          <span className="font-medium text-[#736E67]">Acoustic Placement: </span>
                          <span className="text-[#181614] leading-relaxed text-[11px] sm:text-xs">{space.placement}</span>
                        </div>
                      </div>

                      <div className="flex items-start gap-2">
                        <Sparkles className="w-3.5 h-3.5 text-gold shrink-0 mt-0.5" strokeWidth={1.5} />
                        <div>
                          <span className="font-medium text-[#736E67]">Recommended Synergy: </span>
                          <span className="text-[#181614] font-medium text-[11px] sm:text-xs">{space.recommendedGear}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Bar: Synergy & Explore CTA */}
                <div className="px-3.5 sm:px-4 pb-3.5 pt-0 flex items-center justify-between mt-auto">
                  <span className="text-[10px] sm:text-[11px] text-[#736E67] italic font-serif">
                    {space.synergy}
                  </span>
                  <Link
                    href={`/shop/${space.categorySlug}?${space.filterParam}`}
                    className="h-7 px-3 bg-[#181614] text-white hover:bg-black rounded-full text-[11px] font-medium inline-flex items-center gap-1 transition-all shadow-sm hover:scale-[1.02]"
                  >
                    <span>Explore Space</span>
                    <span className="text-xs">→</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. MASTER AUDIO HOUSES - Brand Heritage & Craftsmanship */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="section-heading-wrapper mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF6EB] text-[#8C6D14] border border-[#E8DCB5] rounded-full text-xs font-medium mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Master Audio Houses</span>
          </div>
          <h2 className="text-[26px] sm:text-[28px] font-medium text-[#181614] tracking-tight text-center">
            Acoustic Pedigree & Craftsmanship
          </h2>
          <div className="w-[40px] h-[2px] bg-gold rounded-full mt-2" />
          <p className="text-xs sm:text-sm text-[#736E67] max-w-md text-center mt-2">
            Explore the storied engineering lineages behind the components that shape the modern high-fidelity landscape.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {BRAND_STORIES.map((brand) => (
            <div
              key={brand.name}
              className="group bg-[#F9F7F3] rounded-2xl overflow-hidden border border-[#EBE5DB] flex flex-col justify-between hover:bg-[#F5F1E8] hover:border-[#D8D0C0] transition-all duration-300"
            >
              <div>
                {/* Compact Visual Engineering Innovation Photo */}
                <div className="relative h-24 sm:h-28 w-full overflow-hidden bg-[#181614]">
                  <Image
                    src={brand.image}
                    alt={brand.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 400px"
                    className="object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

                  {/* Floating Badges */}
                  <div className="absolute top-2 left-2 right-2 flex items-center justify-between">
                    <span className="text-[9px] font-semibold uppercase tracking-wider text-gold px-2 py-0.5 bg-black/60 backdrop-blur-md rounded-full border border-gold/30">
                      {brand.badge}
                    </span>
                    <span className="text-[9px] text-white/85 px-2 py-0.5 bg-black/40 backdrop-blur-sm rounded-full">
                      {brand.origin}
                    </span>
                  </div>

                  <div className="absolute bottom-2 left-2 right-2">
                    <h3 className="text-sm font-medium text-white drop-shadow-sm">
                      {brand.name}
                    </h3>
                  </div>
                </div>

                {/* Content */}
                <div className="p-3.5 sm:p-4">
                  <blockquote className="text-[11px] italic text-[#736E67] pl-2.5 border-l-2 border-gold mb-2.5 leading-relaxed">
                    "{brand.philosophy}"
                  </blockquote>

                  <div className="pt-2 border-t border-[#EBE5DB] space-y-0.5">
                    <span className="text-[10px] text-[#736E67] font-medium block">
                      Engineering Innovation:
                    </span>
                    <span className="text-[11px] text-[#181614] font-medium leading-snug block">
                      {brand.signature}
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-3.5 sm:px-4 pb-3 pt-0 flex justify-end mt-auto">
                <Link
                  href={`/shop?brand=${brand.brandSlug}`}
                  className="text-xs font-medium text-[#181614] hover:text-[#C9A227] flex items-center gap-1 transition-colors"
                >
                  <span>Explore {brand.name}</span>
                  <span className="text-sm">→</span>
                </Link>
              </div>
            </div>
          ))}

          {/* Sixth card: All Brands Gateway */}
          <div className="bg-[#181614] text-white rounded-2xl p-5 flex flex-col justify-between">
            <div className="space-y-2.5">
              <span className="text-[10px] uppercase tracking-wider text-gold font-semibold">
                Global Audiophile Curation
              </span>
              <h3 className="text-lg font-medium text-white">
                50+ Iconic Audio Houses
              </h3>
              <p className="text-xs text-white/70 leading-relaxed">
                From precision Japanese micro-engineering to hand-assembled British transducers, experience the global pantheon of sound reproduction.
              </p>
            </div>

            <div className="pt-5">
              <Link href="/brands">
                <button className="w-full h-9 bg-white text-[#181614] hover:bg-[#F9F7F3] rounded-full text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors">
                  <span>Explore All 50+ Brands</span>
                  <span className="text-sm">→</span>
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. ACOUSTIC PRINCIPLES - Placement Guidelines */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="bg-[#F8F6F2] rounded-3xl p-8 sm:p-10 border border-[#EBE5DB]">
          <div className="max-w-xl mx-auto text-center mb-8">
            <h2 className="text-2xl font-medium text-[#181614] tracking-tight">
              The VIOLA Placement Principles
            </h2>
            <div className="w-[40px] h-[2px] bg-gold rounded-full mx-auto mt-2 mb-3" />
            <p className="text-xs text-[#736E67]">
              Three fundamental acoustic laws for extracting maximum dynamic expression from your system.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl p-5 border border-[#EBE5DB]">
              <div className="w-8 h-8 rounded-full bg-[#FAF6EB] text-[#C9A227] flex items-center justify-center text-xs font-semibold mb-3">
                1
              </div>
              <h4 className="text-sm font-medium text-[#181614] mb-1.5">
                The Equilateral Sweet Spot
              </h4>
              <p className="text-xs text-[#736E67] leading-relaxed">
                Maintain an identical distance between left/right speakers and your primary listening chair for precise stereo center imaging.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-[#EBE5DB]">
              <div className="w-8 h-8 rounded-full bg-[#FAF6EB] text-[#C9A227] flex items-center justify-center text-xs font-semibold mb-3">
                2
              </div>
              <h4 className="text-sm font-medium text-[#181614] mb-1.5">
                Boundary Distance & Bass
              </h4>
              <p className="text-xs text-[#736E67] leading-relaxed">
                Keep rear-ported speakers and subwoofers at least 45cm off wall corners to eliminate acoustic mud and retain punchy bass decay.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-[#EBE5DB]">
              <div className="w-8 h-8 rounded-full bg-[#FAF6EB] text-[#C9A227] flex items-center justify-center text-xs font-semibold mb-3">
                3
              </div>
              <h4 className="text-sm font-medium text-[#181614] mb-1.5">
                Vibration & Surface Isolation
              </h4>
              <p className="text-xs text-[#736E67] leading-relaxed">
                Always decouple analog turntables with elastomeric damping feet or solid granite plinths to isolate mechanical feedback.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. SPLIT SECTION - Lifestyle Showcase */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row items-center gap-6 lg:gap-10">
          <div className="w-full md:w-[57%]">
            <div className="relative aspect-[16/10] md:aspect-[4/1.2] rounded-2xl overflow-hidden bg-[#F9F7F3] border border-[#EBE5DB]">
              <Image
                src={lifestyleImage}
                alt="Matte blue bookshelf speakers in bright modern room"
                fill
                sizes="(max-width: 768px) 100vw, 720px"
                className="object-cover object-center"
              />
            </div>
          </div>

          <div className="w-full md:w-[43%] space-y-3.5">
            <h2 className="text-[26px] sm:text-[30px] font-semibold text-[#181614] leading-tight tracking-tight">
              Smarter, Simpler Sound
            </h2>
            <p className="text-[13px] sm:text-[14px] text-[#736E67] leading-relaxed max-w-[420px]">
              From your first audiophile turntable to an uncompromising multi-zone home theater, VIOLA curates the world’s finest audio equipment for a transcendent listening experience.
            </p>
            <div className="pt-1">
              <Link href="/shop">
                <button className="h-10 px-6 bg-[#181614] text-white hover:bg-black rounded-full text-xs font-medium inline-flex items-center gap-2 transition-all">
                  <span>Explore Catalog</span>
                  <span className="text-sm">→</span>
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6.5. INTERACTIVE SOUND LAB SHOWCASE */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="relative bg-[#181614] rounded-3xl p-8 sm:p-12 text-white border border-[#2D2822] shadow-2xl overflow-hidden">
          {/* Subtle gold radial background glow */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-radial from-[#C9A227]/15 to-transparent pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C9A227]/20 border border-[#C9A227]/40 text-[#E5C158] text-xs font-semibold uppercase tracking-widest">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Industry First • Browser Audio Lab</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-normal font-serif tracking-tight text-white leading-tight">
                Audition High-Fidelity Audio Before You Buy
              </h2>
              <p className="text-xs sm:text-sm text-[#A39E93] leading-relaxed max-w-xl">
                Experience the physical nuance of tube amplification warmth, spin vinyl with an authentic mechanical needle drop, calculate system electrical synergy, and visualize your room’s acoustic sweet spot.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link href="/experience?tab=lab">
                  <button className="h-11 px-6 bg-[#C9A227] hover:bg-[#B38F1E] text-black font-semibold rounded-full text-xs inline-flex items-center gap-2 transition-all shadow-md active:scale-98">
                    <span>Enter Sound Lab</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </Link>
                <Link href="/experience?tab=rig-builder">
                  <button className="h-11 px-6 bg-white/10 hover:bg-white/20 text-white font-medium rounded-full text-xs inline-flex items-center gap-2 transition-all border border-white/10">
                    <span>Build Matched Rig</span>
                  </button>
                </Link>
              </div>
            </div>

            {/* Quick 4 Feature Mini-Pillars */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-3">
              <Link
                href="/experience?tab=lab"
                className="p-4 rounded-2xl bg-white/5 border border-white/10 hover:border-[#C9A227] transition-all group"
              >
                <span className="text-xl">🎵</span>
                <p className="text-xs font-semibold text-white mt-2 group-hover:text-[#E5C158]">
                  Virtual Sound Room
                </p>
                <p className="text-[10px] text-[#A39E93] mt-0.5">
                  Web Audio audition & dual analog VU meters
                </p>
              </Link>
              <Link
                href="/experience?tab=turntable"
                className="p-4 rounded-2xl bg-white/5 border border-white/10 hover:border-[#C9A227] transition-all group"
              >
                <span className="text-xl">💽</span>
                <p className="text-xs font-semibold text-white mt-2 group-hover:text-[#E5C158]">
                  Needle Drop Studio
                </p>
                <p className="text-[10px] text-[#A39E93] mt-0.5">
                  33/45 RPM turntable spinning console
                </p>
              </Link>
              <Link
                href="/experience?tab=rig-builder"
                className="p-4 rounded-2xl bg-white/5 border border-white/10 hover:border-[#C9A227] transition-all group"
              >
                <span className="text-xl">⚡</span>
                <p className="text-xs font-semibold text-white mt-2 group-hover:text-[#E5C158]">
                  Synergy Matcher
                </p>
                <p className="text-[10px] text-[#A39E93] mt-0.5">
                  Real DB wattage & impedance match
                </p>
              </Link>
              <Link
                href="/experience?tab=room"
                className="p-4 rounded-2xl bg-white/5 border border-white/10 hover:border-[#C9A227] transition-all group"
              >
                <span className="text-xl">🛋️</span>
                <p className="text-xs font-semibold text-white mt-2 group-hover:text-[#E5C158]">
                  Acoustic Sweet Spot
                </p>
                <p className="text-[10px] text-[#A39E93] mt-0.5">
                  Room dispersion & listening angle
                </p>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7. STATS ROW */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-2">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-0 md:divide-x divide-[#EBE5DB] py-4 bg-[#F8F6F2] rounded-3xl border border-[#EBE5DB]">
          <div className="flex items-center justify-start md:justify-center gap-3.5 px-4">
            <Package className="w-9 h-9 text-[#181614] shrink-0" strokeWidth={1.25} />
            <div className="flex flex-col">
              <span className="text-[22px] font-semibold text-[#181614] leading-tight">
                500+
              </span>
              <span className="text-[14px] text-[#736E67]">Curated Gear</span>
            </div>
          </div>

          <div className="flex items-center justify-start md:justify-center gap-3.5 px-4">
            <Tag className="w-9 h-9 text-[#181614] shrink-0" strokeWidth={1.25} />
            <div className="flex flex-col">
              <span className="text-[22px] font-semibold text-[#181614] leading-tight">
                50+
              </span>
              <span className="text-[14px] text-[#736E67]">Iconic Brands</span>
            </div>
          </div>

          <div className="flex items-center justify-start md:justify-center gap-3.5 px-4">
            <Users className="w-9 h-9 text-[#181614] shrink-0" strokeWidth={1.25} />
            <div className="flex flex-col">
              <span className="text-[22px] font-semibold text-[#181614] leading-tight">
                10,000+
              </span>
              <span className="text-[14px] text-[#736E67]">Audiophiles</span>
            </div>
          </div>

          <div className="flex items-center justify-start md:justify-center gap-3.5 px-4">
            <Truck className="w-9 h-9 text-[#181614] shrink-0" strokeWidth={1.25} />
            <div className="flex flex-col">
              <span className="text-[22px] font-semibold text-[#181614] leading-tight">
                Pan-India
              </span>
              <span className="text-[14px] text-[#736E67]">White-Glove Delivery</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
