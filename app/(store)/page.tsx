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
} from "lucide-react";
import { getAudioCategoryIcon } from "@/components/common/AudioIcons";
import { createClient } from "@/lib/supabase/server";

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
  },
  {
    name: "KEF",
    origin: "Maidstone, England • Est. 1961",
    philosophy: "Sound so natural you can almost reach out and touch it.",
    signature: "Uni-Q® Point-Source Coaxial Driver Array",
    badge: "Pioneering British Acoustic Science",
    brandSlug: "kef",
  },
  {
    name: "Marantz",
    origin: "New York / Japan • Est. 1953",
    philosophy: "Because music matters — reproduced with artisan warmth and organic dynamic soul.",
    signature: "Discrete HDAM Circuitry & Toroidal Power Supply",
    badge: "70 Years of Musicality",
    brandSlug: "marantz",
  },
  {
    name: "Pro-Ject Audio Systems",
    origin: "Mistelbach, Austria • Est. 1991",
    philosophy: "Pure analog playback free from superfluous electronic interference.",
    signature: "Single-Piece Carbon Fiber Tonearms & Anti-Resonant Platters",
    badge: "European Analog Purism",
    brandSlug: "pro-ject",
  },
  {
    name: "Klipsch",
    origin: "Hope, Arkansas, USA • Est. 1946",
    philosophy: "High efficiency, low distortion, and controlled directivity for live concert power.",
    signature: "Silicon Composite Hybrid Tractrix® Horns",
    badge: "Legendary American Dynamics",
    brandSlug: "klipsch",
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
      {/* 1. HERO SECTION - Full-width, rounded bottom corners (24px) */}
      <section className="w-full relative overflow-hidden bg-[#0A0A0A] rounded-b-[24px]">
        {/* Background Image with dark left-to-right gradient overlay */}
        <div className="absolute inset-0 z-0">
          <Image
            src={heroBannerImage}
            alt="Audio speaker grille and woofer cone texture"
            fill
            priority
            sizes="100vw"
            className="object-cover object-right-center opacity-70"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to right, rgba(10, 10, 10, 0.95) 0%, rgba(10, 10, 10, 0.75) 45%, rgba(10, 10, 10, 0.25) 100%)",
            }}
          />
        </div>

        {/* Content container aligned with 1280px container */}
        <div className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-6 h-[400px] md:h-[320px] lg:h-[340px] flex flex-col justify-between py-6 sm:py-7">
          {/* Top text block: Headline max-width ~40% wrapping to 3 lines */}
          <div className="max-w-xl md:max-w-[42%] pt-2">
            <h1
              className="text-white uppercase font-light tracking-[0.12em] leading-[1.15]"
              style={{
                fontFamily: "var(--font-poppins)",
                fontSize: "clamp(26px, 2.8vw, 42px)",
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
            <div className="w-[40px] h-[2px] bg-gold rounded-full my-2.5" />

            <p className="text-[13px] sm:text-[14px] text-white/80 font-normal tracking-wide">
              Curated Masterpieces. Acoustic Architecture for Every Space.
            </p>
          </div>

          {/* Bottom of hero: brand logos row */}
          <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-6 sm:gap-8 overflow-x-auto no-scrollbar py-1">
              {brandsList.map((brand) => (
                <div key={brand.slug} className="shrink-0 flex items-center">
                  {brand.logo_url ? (
                    <Image
                      src={brand.logo_url}
                      alt={brand.name}
                      width={80}
                      height={20}
                      className="h-[18px] sm:h-[20px] w-auto object-contain grayscale brightness-0 invert opacity-90 hover:opacity-100 transition-opacity"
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
                <button className="h-8 px-4 bg-white text-[#181614] hover:bg-[#F9F7F3] rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap">
                  <span>View all Brands</span>
                  <span className="text-sm">→</span>
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>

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

      {/* 3. SOUND IN YOUR SPACE - Spatial & Placement Architecture */}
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {LISTENING_SPACES.map((space) => {
            const Icon = space.icon;
            return (
              <div
                key={space.id}
                className="bg-[#F9F7F3] rounded-3xl p-6 sm:p-8 border border-[#EBE5DB] flex flex-col justify-between hover:border-[#D8D0C0] hover:shadow-subtle transition-all duration-200"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 rounded-2xl bg-white border border-[#EBE5DB] flex items-center justify-center text-[#181614]">
                      <Icon className="w-5 h-5 text-gold" strokeWidth={1.5} />
                    </div>
                    <span className="px-3 py-1 bg-[#F3EFE7] text-[#736E67] rounded-full text-[11px] font-medium">
                      {space.roomSize}
                    </span>
                  </div>

                  <h3 className="text-xl font-medium text-[#181614] mb-1.5">
                    {space.title}
                  </h3>
                  <p className="text-xs text-[#736E67] mb-5 leading-relaxed">
                    {space.tagline}
                  </p>

                  <div className="space-y-3 pt-4 border-t border-[#EBE5DB]/70 text-xs text-[#181614]">
                    <div className="flex items-start gap-2.5">
                      <Sliders className="w-4 h-4 text-gold shrink-0 mt-0.5" strokeWidth={1.5} />
                      <div>
                        <span className="font-medium text-[#736E67]">Acoustic Placement: </span>
                        <span className="text-[#181614]">{space.placement}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <Sparkles className="w-4 h-4 text-gold shrink-0" strokeWidth={1.5} />
                      <div>
                        <span className="font-medium text-[#736E67]">Recommended Synergy: </span>
                        <span className="text-[#181614] font-medium">{space.recommendedGear}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-[#EBE5DB] flex items-center justify-between">
                  <span className="text-[11px] text-[#736E67] italic">
                    {space.synergy}
                  </span>
                  <Link
                    href={`/shop/${space.categorySlug}?${space.filterParam}`}
                    className="h-8 px-4 bg-[#181614] text-white hover:bg-black rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                  >
                    <span>Explore Space</span>
                    <span className="text-sm">→</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. MASTER AUDIO HOUSES - Brand Heritage & Philosophy */}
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {BRAND_STORIES.map((brand) => (
            <div
              key={brand.name}
              className="bg-[#F9F7F3] rounded-3xl p-6 border border-[#EBE5DB] flex flex-col justify-between hover:bg-[#F5F1E8] transition-all duration-200"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#C9A227]">
                    {brand.badge}
                  </span>
                  <span className="text-[11px] text-[#736E67]">
                    {brand.origin}
                  </span>
                </div>

                <h3 className="text-lg font-medium text-[#181614] mb-2">
                  {brand.name}
                </h3>

                <blockquote className="text-xs italic text-[#736E67] pl-3 border-l-2 border-gold mb-4 leading-relaxed">
                  "{brand.philosophy}"
                </blockquote>

                <div className="pt-3 border-t border-[#EBE5DB] space-y-1">
                  <span className="text-[11px] text-[#736E67] font-medium block">
                    Engineering Innovation:
                  </span>
                  <span className="text-xs text-[#181614] font-medium">
                    {brand.signature}
                  </span>
                </div>
              </div>

              <div className="pt-5 mt-5 border-t border-[#EBE5DB] flex justify-end">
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
          <div className="bg-[#181614] text-white rounded-3xl p-6 flex flex-col justify-between">
            <div className="space-y-3">
              <span className="text-[10px] uppercase tracking-wider text-gold font-semibold">
                Global Audiophile Curation
              </span>
              <h3 className="text-xl font-medium text-white">
                50+ Iconic Audio Houses
              </h3>
              <p className="text-xs text-white/70 leading-relaxed">
                From precision Japanese micro-engineering to hand-assembled British transducers, experience the global pantheon of sound reproduction.
              </p>
            </div>

            <div className="pt-6">
              <Link href="/brands">
                <button className="w-full h-10 bg-white text-[#181614] hover:bg-[#F9F7F3] rounded-full text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors">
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
