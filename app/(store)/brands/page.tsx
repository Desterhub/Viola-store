import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Metadata } from "next";
import {
  ShieldCheck,
  Award,
  ArrowRight,
  Sparkles,
  Radio,
  CheckCircle2,
  Lock,
  Truck,
} from "lucide-react";
import { BrandLogo } from "@/components/brands/BrandLogo";

export const metadata: Metadata = {
  title: "Official Audio Partners & Curated Brands | VIOLA",
  description:
    "Explore our portfolio of world-renowned audiophile brands. 100% genuine authorized Indian distribution with manufacturer warranties.",
};

interface BrandItem {
  name: string;
  slug: string;
  country: string;
  flag: string;
  tagline: string;
  desc: string;
  iconicHero: string;
  signatureTech: string;
  categories: string[];
  image: string;
  isFlagship?: boolean;
}

// Strictly ordered: Top revered brands first to showcase premier official tier
const BRANDS: BrandItem[] = [
  {
    name: "Bowers & Wilkins",
    slug: "bowers-wilkins",
    country: "United Kingdom",
    flag: "🇬🇧",
    tagline: "The Reference Loudspeaker of Abbey Road Studios",
    iconicHero: "801 D4 Flagship Reference Tower",
    desc: "Over five decades of uncompromising acoustic research. Legendary diamond dome tweeters, Continuum midrange cones, and Matrix internal bracing engineered for absolute sonic purity.",
    signatureTech: "Solid-Body Diamond Tweeters • Continuum Cones",
    categories: ["Floorstanding", "Bookshelf", "Architectural"],
    image: "/images/brands/bw_801d4.jpg",
    isFlagship: true,
  },
  {
    name: "KEF",
    slug: "kef",
    country: "United Kingdom",
    flag: "🇬🇧",
    tagline: "Pioneers of Uni-Q & Metamaterial Absorption",
    iconicHero: "Blade One Meta Sculpted Acoustic Monolith",
    desc: "Renowned for revolutionary point-source drivers and MAT absorption labyrinths that eliminate 99% of rear tweeter distortion, producing an expansive, holographic stereo soundstage.",
    signatureTech: "Uni-Q 12th Gen Driver Array • MAT Technology",
    categories: ["Active Wireless", "Bookshelf", "Subwoofers"],
    image: "/images/brands/kef_blade.jpg",
    isFlagship: true,
  },
  {
    name: "Marantz",
    slug: "marantz",
    country: "Japan / USA",
    flag: "🇯🇵",
    tagline: "Because Music Matters — 70+ Years of Pure Musicality",
    iconicHero: "Model 40n / Model 30 Analog Amplifier",
    desc: "Celebrated for proprietary discrete HDAM analog amplification stages, oversized toroidal power transformers, and an iconic warm, rich sound that reveals every harmonic layer.",
    signatureTech: "Discrete HDAM Modules • Toroidal Transformers",
    categories: ["Integrated Amplifiers", "AV Receivers", "Stereo"],
    image: "/images/brands/marantz_amp.jpg",
    isFlagship: true,
  },
  {
    name: "Klipsch",
    slug: "klipsch",
    country: "United States",
    flag: "🇺🇸",
    tagline: "High Efficiency, Low Distortion & Dynamic Power",
    iconicHero: "Klipschorn AK6 Heritage Folded Horn",
    desc: "Legendary American horn-loaded acoustic architecture delivering breathtaking concert dynamics, tactile transient snap, and high sensitivity that pairs effortlessly with any amplifier.",
    signatureTech: "90°x90° Tractrix Horns • Cerametallic Woofers",
    categories: ["Heritage Loudspeakers", "Home Theater", "Reference"],
    image: "/images/brands/klipsch_horn.jpg",
    isFlagship: true,
  },
  {
    name: "Pro-Ject",
    slug: "pro-ject",
    country: "Austria",
    flag: "🇦🇹",
    tagline: "World's Premier Audiophile Turntable Manufacturer",
    iconicHero: "Signature 12 / Debut PRO Carbon Turntable",
    desc: "Handcrafted in Europe with single-piece carbon fiber tonearms, heavy TPE-damped platters, and ultra-quiet synchronous DC motors for the purest analog vinyl playback.",
    signatureTech: "Carbon Fiber Tonearms • Anti-Resonant Platters",
    categories: ["Belt-Drive Turntables", "Phono Stages", "Hi-Fi"],
    image: "/images/brands/project_turntable.jpg",
    isFlagship: true,
  },
  {
    name: "SVS",
    slug: "svs",
    country: "United States",
    flag: "🇺🇸",
    tagline: "Subterranean Sub-Bass Authority (< 19Hz)",
    iconicHero: "SB16-Ultra 16-Inch Reference Subwoofer",
    desc: "The undisputed reference benchmark in sub-bass reproduction. Dual ferrite magnet engines, massive high-excursion cones, and Sledge DSP amplification deliver earth-shaking yet musically nimble bass.",
    signatureTech: "High-Excursion Drivers • Sledge DSP Amps",
    categories: ["Powered Subwoofers", "Home Cinema", "Hi-Fi"],
    image: "/images/brands/svs_subwoofer.jpg",
    isFlagship: true,
  },
  {
    name: "DALI",
    slug: "dali",
    country: "Denmark",
    flag: "🇩🇰",
    tagline: "In Admiration of Music — Danish Acoustic Artistry",
    iconicHero: "KORE / Epicon 8 Danish Flagship Loudspeaker",
    desc: "Danish Audiophile Loudspeaker Industries. Famous for their hybrid ribbon/soft dome tweeter modules and proprietary SMC wood-fiber drivers that banish harmonic distortion.",
    signatureTech: "Hybrid Ribbon Tweeters • SMC Wood-Fiber Cones",
    categories: ["Tower Speakers", "Bookshelf", "Center Channels"],
    image: "/images/brands/dali_speaker.jpg",
  },
  {
    name: "Audio-Technica",
    slug: "audio-technica",
    country: "Japan",
    flag: "🇯🇵",
    tagline: "Handcrafted Japanese Phono Transducers & Analog Purity",
    iconicHero: "AT-LP120X Direct-Drive Studio Turntable",
    desc: "Over 60 years of precision phono cartridge and turntable engineering. Renowned for direct-drive motors, Dual Moving Coil (MC) generators, and MicroLinear diamond styli that extract micro-details locked deep in vinyl grooves.",
    signatureTech: "Direct-Drive Motor • Dual Moving Coil (MC) Phono Styli",
    categories: ["Direct-Drive Turntables", "Cartridges", "Phono Accessories"],
    image: "/images/brands/audiotechnica_lp120.jpg",
  },
  {
    name: "Monitor Audio",
    slug: "monitor-audio",
    country: "United Kingdom",
    flag: "🇬🇧",
    tagline: "British Architectural Excellence & C-CAM Metal Transducers",
    iconicHero: "Platinum 300 3G MPD III Reference Tower",
    desc: "Pioneers of Ceramic-Coated Aluminum/Magnesium alloy drivers. Delivers transparent high frequencies, lightning-fast midrange clarity, and exquisite handcrafted real-wood cabinetry.",
    signatureTech: "C-CAM Gold Dome Tweeters • RST II Metal Cones",
    categories: ["Floorstanding", "Surround Satellites", "In-Wall"],
    image: "/images/brands/monitoraudio_platinum.jpg",
  },
  {
    name: "Sonos",
    slug: "sonos",
    country: "United States",
    flag: "🇺🇸",
    tagline: "High-Resolution Spatial Audio & Wireless Multi-Room",
    iconicHero: "Era 300 Spatial Audio Hourglass Array",
    desc: "Precision acoustic arrays with Trueplay room-tuning technology. Unifies multi-room listening and immersive Dolby Atmos spatial audio with effortless digital control.",
    signatureTech: "Trueplay Acoustic Calibration • Spatial Waveguides",
    categories: ["Wireless Speakers", "Soundbars", "Multi-Room Amps"],
    image: "/images/brands/sonos_era.jpg",
  },
  {
    name: "Denon",
    slug: "denon",
    country: "Japan",
    flag: "🇯🇵",
    tagline: "Over 110 Years of Master Japanese Engineering",
    iconicHero: "PMA-A110 110th Anniversary Master Amplifier",
    desc: "Japan's oldest audio manufacturer. World-class AV receivers, discrete high-current stereo amplifiers, and reference DACs tuned by master sound artists in Shirakawa, Japan.",
    signatureTech: "Ultra High Current (UHC-MOS) • 8K Master Processing",
    categories: ["AV Receivers", "Integrated Amps", "CD Players"],
    image: "/images/brands/denon_pma.jpg",
  },
  {
    name: "Yamaha",
    slug: "yamaha",
    country: "Japan",
    flag: "🇯🇵",
    tagline: "Natural Sound Philosophy Born from Concert Hall Pianos",
    iconicHero: "A-S3200 Dual Analog VU-Meter Flagship Amplifier",
    desc: "Decades of acoustic expertise crafted from building the world's finest concert grand pianos. Symmetrical direct amplification circuitry that recreates instruments with absolute authenticity.",
    signatureTech: "ToP-ART Symmetrical Circuitry • Dual Needle VU Meters",
    categories: ["Stereo Receivers", "Outdoor Speakers", "Integrated Amps"],
    image: "/images/brands/yamaha_meters.jpg",
  },
];

export default function BrandsPage() {
  return (
    <div className="w-full bg-[#FAF8F5] min-h-screen py-10 sm:py-16">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-12">
        {/* Page Hero Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#C9A227]/15 border border-[#C9A227]/40 text-[#8C6D14] text-xs font-semibold tracking-wider uppercase">
            <Award className="w-4 h-4 text-[#C9A227]" />
            <span>Official Authorized Audio Partners</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-medium text-[#181614] tracking-tight">
            The World&apos;s Most Revered Audio Houses
          </h1>

          <p className="text-sm sm:text-base text-[#6B7280] leading-relaxed">
            VIOLA partners exclusively with certified global manufacturers and authorized Indian distributors. Every component is guaranteed 100% genuine, backed by a 2-Year Direct Indian Warranty, white-glove setup, and certified master acoustic bench testing.
          </p>
        </div>

        {/* 4 Trust & Authenticity Badges */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 p-5 rounded-2xl bg-white border border-[#EBE5DB] shadow-xs">
          <div className="flex items-center gap-3 p-2">
            <div className="w-9 h-9 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#181614]">100% Authorized</p>
              <p className="text-[10px] text-[#736E67]">Official Indian Distribution</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-2">
            <div className="w-9 h-9 rounded-xl bg-[#FEF3C7] text-[#92400E] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#181614]">2-Year Warranty</p>
              <p className="text-[10px] text-[#736E67]">Direct Manufacturer Cover</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-2">
            <div className="w-9 h-9 rounded-xl bg-[#DBEAFE] text-[#1D4ED8] flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#181614]">White-Glove Transit</p>
              <p className="text-[10px] text-[#736E67]">Specialized Fragile Logistics</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-2">
            <div className="w-9 h-9 rounded-xl bg-[#F3E8FF] text-[#7E22CE] flex items-center justify-center shrink-0">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#181614]">Sound Lab Certified</p>
              <p className="text-[10px] text-[#736E67]">Acoustic Matching & Setup</p>
            </div>
          </div>
        </div>

        {/* Brand Showcase Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {BRANDS.map((brand, idx) => (
            <div
              key={brand.slug}
              className="group rounded-3xl bg-white border border-[#EBE5DB] hover:border-[#C9A227] transition-all duration-300 shadow-sm hover:shadow-xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                {/* Hero Creative Image with Official Badges */}
                <div className="relative h-56 w-full overflow-hidden bg-[#181614]">
                  <Image
                    src={brand.image}
                    alt={`${brand.name} official audio equipment`}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out opacity-90 group-hover:opacity-100"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/20" />

                  {/* Top Floating Badges */}
                  <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between z-10">
                    <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white text-[11px] font-medium flex items-center gap-1.5 shadow-sm">
                      <span>{brand.flag}</span>
                      <span>{brand.country}</span>
                    </span>

                    <span className="px-2.5 py-1 rounded-full bg-[#181614]/85 text-[#E5C158] border border-[#C9A227]/40 backdrop-blur-md text-[10px] font-semibold flex items-center gap-1 shadow-sm">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#C9A227]" />
                      <span>Authorized Partner</span>
                    </span>
                  </div>

                  {/* Official Brand Logo Box */}
                  <div className="absolute bottom-3 left-4 right-4 z-10 flex items-end justify-between">
                    <div className="bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-xl shadow-lg border border-white/40 text-black max-w-[200px]">
                      <BrandLogo brand={brand.name} className="h-5 w-auto" />
                    </div>

                    {brand.isFlagship && (
                      <span className="px-2 py-0.5 rounded-md bg-[#C9A227] text-black text-[9px] font-bold uppercase tracking-wider shadow-sm">
                        Premier Tier
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Content */}
                <div className="p-5 sm:p-6 space-y-3.5">
                  <div>
                    <h2 className="text-lg font-semibold text-[#181614] group-hover:text-[#8C6D14] transition-colors">
                      {brand.name}
                    </h2>
                    <p className="text-xs font-medium text-[#736E67] mt-0.5 italic">
                      &ldquo;{brand.tagline}&rdquo;
                    </p>
                  </div>

                  <p className="text-xs text-[#524E48] leading-relaxed line-clamp-3">
                    {brand.desc}
                  </p>

                  {/* Iconic Flagship Model */}
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#F4F1EA] border border-[#EBE5DB] text-[11px]">
                    <Sparkles className="w-3.5 h-3.5 text-[#C9A227] shrink-0" />
                    <span className="text-[#736E67]">
                      <strong className="text-[#181614] font-semibold">Iconic Benchmark:</strong>{" "}
                      <span className="text-[#8C6D14] font-medium">{brand.iconicHero}</span>
                    </span>
                  </div>

                  {/* Signature Technology */}
                  <div className="p-2.5 rounded-xl bg-[#FAF8F5] border border-[#EBE5DB] text-[11px] text-[#181614]">
                    <span className="text-[9px] text-[#8C8270] uppercase font-bold tracking-wider block mb-0.5">
                      Signature Innovation
                    </span>
                    <span className="font-mono text-[10px] font-medium text-[#8C6D14]">
                      {brand.signatureTech}
                    </span>
                  </div>

                  {/* Categories Pills */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {brand.categories.map((cat) => (
                      <span
                        key={cat}
                        className="px-2 py-0.5 rounded-md bg-[#F3F4F6] text-[#4B5563] text-[10px] font-medium"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="p-5 pt-0 flex items-center justify-between border-t border-[#F3F0EB] mt-2">
                <Link
                  href={`/shop?brand=${encodeURIComponent(brand.name)}`}
                  className="h-9 px-4 bg-[#181614] hover:bg-black group-hover:bg-[#C9A227] group-hover:text-black text-white text-xs font-semibold rounded-full inline-flex items-center gap-1.5 transition-all shadow-xs"
                >
                  <span>Explore Gear</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </Link>

                <Link
                  href={`/experience?tab=lab`}
                  className="text-[11px] font-semibold text-[#736E67] hover:text-[#181614] flex items-center gap-1 transition-colors"
                >
                  <Sparkles className="w-3 h-3 text-[#C9A227]" />
                  <span>Audition Tone</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
