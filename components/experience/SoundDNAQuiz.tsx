"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Sparkles,
  ArrowRight,
  RotateCcw,
  ShoppingBag,
  Radio,
  Sliders,
  CheckCircle2,
  Volume2,
  Disc,
  Layers,
  Heart,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatINR } from "@/lib/utils/currency";
import { useCart } from "@/hooks/useCart";
import { soundLab } from "./SoundLabAudioEngine";
import { toast } from "sonner";

interface RealProduct {
  id: string;
  name: string;
  slug: string;
  price_mrp: number;
  price_discounted: number | null;
  main_image_url: string | null;
  brand_name: string;
  category_slug: string;
}

interface PersonaResult {
  title: string;
  tagline: string;
  description: string;
  acousticTraits: string[];
  recommendedCategory: string;
  labPreset: {
    track: "jazz" | "classical" | "vinyl" | "bass";
    tubeAmp: boolean;
    speakerProfile: "bookshelf" | "tower";
    subwoofer: boolean;
  };
}

const QUESTIONS = [
  {
    id: "soul",
    title: "1. What acoustic feeling stirs your soul?",
    subtitle: "Select the sonic texture that gives you goosebumps.",
    options: [
      {
        id: "vinyl-warmth",
        label: "Warm Analog & Intimate Vocals",
        desc: "Lush midrange presence, natural acoustic instruments, and vinyl dust rituals.",
        icon: Disc,
        personaBias: "analog",
      },
      {
        id: "symphonic-scale",
        label: "Symphonic Grandeur & Staging",
        desc: "Massive dynamic swings from pianissimo whispers to full orchestral crescendos.",
        icon: Volume2,
        personaBias: "symphonic",
      },
      {
        id: "visceral-bass",
        label: "Subterranean Sub-Bass Punch",
        desc: "Chest-thumping 30Hz impact, deep organ pedal notes, and tight electronic basslines.",
        icon: Radio,
        personaBias: "bass",
      },
      {
        id: "studio-precision",
        label: "Surgical Near-Field Precision",
        desc: "Microscopic detail, neutral vocal positioning, and zero soundstage coloration.",
        icon: Sliders,
        personaBias: "studio",
      },
    ],
  },
  {
    id: "space",
    title: "2. Describe your primary listening environment",
    subtitle: "Room dimensions dictate how low-frequency acoustic energy pressurizes.",
    options: [
      {
        id: "cozy-den",
        label: "Intimate Studio / Bedroom (< 180 sq ft)",
        desc: "Near-field listening where oversized floor towers could cause acoustic boom.",
        icon: Layers,
        personaBias: "studio",
      },
      {
        id: "medium-room",
        label: "Dedicated Acoustic Den (180 – 350 sq ft)",
        desc: "Balanced stereo imaging space with controlled boundary reflections.",
        icon: Disc,
        personaBias: "analog",
      },
      {
        id: "large-open",
        label: "Expansive Open Living Room (350 – 700 sq ft)",
        desc: "Needs high sound pressure and wide dispersion to fill voluminous architecture.",
        icon: Volume2,
        personaBias: "symphonic",
      },
      {
        id: "heavy-theater",
        label: "Dedicated Audiophile & Cinema Space",
        desc: "Requires active sub-bass reinforcement below 80Hz.",
        icon: Radio,
        personaBias: "bass",
      },
    ],
  },
  {
    id: "source",
    title: "3. What is your preferred playback ritual?",
    subtitle: "The source signal shapes the entire amplification topology.",
    options: [
      {
        id: "vinyl-turntable",
        label: "Tactile Vinyl & Phono Cartridge",
        desc: "Physical records, tonearm cueing, and warm harmonic analog saturation.",
        icon: Disc,
        personaBias: "analog",
      },
      {
        id: "hires-streaming",
        label: "Lossless High-Res Streaming (FLAC / DSD)",
        desc: "Pure digital-to-analog decoding with ultra-low total harmonic distortion.",
        icon: Sparkles,
        personaBias: "studio",
      },
      {
        id: "concert-amps",
        label: "High-Current Power Amplification",
        desc: "Effortless wattage headroom capable of driving demanding tower impedance curves.",
        icon: Volume2,
        personaBias: "symphonic",
      },
      {
        id: "sub-beats",
        label: "Cinematic Organ & Sub-Bass Drops",
        desc: "High-excursion woofers and high-wattage Class-D sub drivers.",
        icon: Radio,
        personaBias: "bass",
      },
    ],
  },
];

const PERSONAS: Record<string, PersonaResult> = {
  analog: {
    title: "The Analog Purist",
    tagline: "Devoted to Organic Warmth, Midrange Intimacy & Vinyl Rituals",
    description:
      "You appreciate the tactile soul of music. Harsh digital compression fatigues your ears; you thrive in lush 2nd-order harmonics, rich acoustic guitars, and the authentic breathing room of vinyl pressings.",
    acousticTraits: [
      "2nd-Order Harmonic Saturation",
      "Silky Smooth Vocal Sibilance",
      "Intimate Near-Field Staging",
      "Vibration-Damped Phono Geometry",
    ],
    recommendedCategory: "turntables",
    labPreset: {
      track: "vinyl",
      tubeAmp: true,
      speakerProfile: "bookshelf",
      subwoofer: false,
    },
  },
  symphonic: {
    title: "The Symphonic Connoisseur",
    tagline: "Demands Concert-Hall Dynamic Headroom & Holographic Staging",
    description:
      "You crave the full visceral scale of an orchestra or live arena. You need floor-standing towers with massive power handling that can reproduce effortless dynamics without straining.",
    acousticTraits: [
      "Expansive 3D Soundstage Width",
      "Wide Dynamic Headroom (Whisper to Crescendo)",
      "Pinpoint Orchestral Instrument Separation",
      "Linear Frequency Extension to 28Hz",
    ],
    recommendedCategory: "speakers",
    labPreset: {
      track: "classical",
      tubeAmp: false,
      speakerProfile: "tower",
      subwoofer: true,
    },
  },
  bass: {
    title: "The Subterranean Basshound",
    tagline: "Craves Visceral Low-End Pressure (<30Hz) & High SPL Punch",
    description:
      "For you, sound must be physically felt in the chest. You require long-throw driver excursion and high-current Class-D subwoofer amplifiers to pressurize the bottom octaves of your room.",
    acousticTraits: [
      "Sub-Acoustic Energy Between 20Hz – 80Hz",
      "Fast Transient Kick-Drum Response",
      "Zero Cabinet Port Turbulence",
      "Tactile Low-Frequency Air Displacement",
    ],
    recommendedCategory: "subwoofers",
    labPreset: {
      track: "bass",
      tubeAmp: false,
      speakerProfile: "tower",
      subwoofer: true,
    },
  },
  studio: {
    title: "The Reference Artisan",
    tagline: "Seeks Uncolored Fidelity, Transparent Midranges & Micro-Detail",
    description:
      "You listen like a mastering engineer. You want to hear the exact breath of the singer, the room reflection behind the piano, and zero artificial bass coloration.",
    acousticTraits: [
      "Flat Frequency Response Curve (±1.5dB)",
      "Ultra-Fast Transient Driver Decay",
      "Surgical Center-Vocal Imaging",
      "Zero Internal Cabinet Standing Waves",
    ],
    recommendedCategory: "speakers",
    labPreset: {
      track: "jazz",
      tubeAmp: false,
      speakerProfile: "bookshelf",
      subwoofer: false,
    },
  },
};

export function SoundDNAQuiz({ onCompleteAction }: { onCompleteAction?: (preset: PersonaResult["labPreset"]) => void }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [calculatedPersona, setCalculatedPersona] = useState<PersonaResult | null>(null);
  const [recommendedGear, setRecommendedGear] = useState<RealProduct[]>([]);
  const [loadingGear, setLoadingGear] = useState(false);
  const addItem = useCart((state) => state.addItem);
  const supabase = createClient();

  const handleSelectOption = (questionId: string, optionId: string, bias: string) => {
    soundLab.triggerHaptic(14);
    const nextAnswers = { ...answers, [questionId]: bias };
    setAnswers(nextAnswers);

    if (currentStep < QUESTIONS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      // Calculate winner bias
      const counts: Record<string, number> = { analog: 0, symphonic: 0, bass: 0, studio: 0 };
      Object.values(nextAnswers).forEach((biasVal) => {
        if (counts[biasVal] !== undefined) counts[biasVal]++;
      });

      let winner = "analog";
      let maxCount = -1;
      Object.entries(counts).forEach(([personaKey, count]) => {
        if (count > maxCount) {
          maxCount = count;
          winner = personaKey;
        }
      });

      const persona = PERSONAS[winner] || PERSONAS.analog;
      setCalculatedPersona(persona);
      soundLab.triggerHaptic([20, 40, 25]);
      loadGearForPersona(persona.recommendedCategory);
    }
  };

  const loadGearForPersona = async (categorySlug: string) => {
    setLoadingGear(true);
    try {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, slug, price_mrp, price_discounted, main_image_url, category:categories!inner(slug), brand:brands(name)")
        .eq("status", "published");

      if (!error && data) {
        const mapped: RealProduct[] = data.map((p: any) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          price_mrp: p.price_mrp,
          price_discounted: p.price_discounted,
          main_image_url: p.main_image_url,
          brand_name: p.brand?.name || "Audiophile",
          category_slug: p.category?.slug || "speakers",
        }));

        // Filter gear related to persona category
        let matches = mapped.filter((p) => p.category_slug === categorySlug);
        if (matches.length < 2) matches = mapped.slice(0, 3);
        setRecommendedGear(matches.slice(0, 3));
      }
    } catch (err) {
      console.warn("Failed to load gear for persona:", err);
    } finally {
      setLoadingGear(false);
    }
  };

  const resetQuiz = () => {
    soundLab.triggerHaptic(12);
    setAnswers({});
    setCurrentStep(0);
    setCalculatedPersona(null);
  };

  const question = QUESTIONS[currentStep];

  return (
    <div className="bg-[#181614] rounded-3xl p-6 sm:p-10 border border-[#2D2822] shadow-2xl text-white space-y-8">
      {/* Quiz Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 bg-[#C9A227]/20 border border-[#C9A227]/40 text-[#E5C158] text-[10px] font-bold rounded-full uppercase tracking-wider">
              Acoustic Profiler
            </span>
            <span className="text-xs text-[#A39E93]">60-Second Hi-Fi Matcher</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-medium tracking-tight text-white mt-1">
            Discover Your Audio DNA
          </h2>
        </div>

        {/* Step Indicator */}
        {!calculatedPersona && (
          <div className="flex items-center gap-1.5">
            {QUESTIONS.map((_, idx) => (
              <div
                key={idx}
                className={`h-1.5 rounded-full transition-all ${
                  idx === currentStep
                    ? "w-8 bg-[#C9A227]"
                    : idx < currentStep
                    ? "w-4 bg-white/40"
                    : "w-4 bg-white/10"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Question State */}
      {!calculatedPersona ? (
        <div className="space-y-6 max-w-3xl mx-auto">
          <div className="text-center space-y-1">
            <h3 className="text-xl sm:text-2xl font-medium text-white">{question.title}</h3>
            <p className="text-xs sm:text-sm text-[#A39E93]">{question.subtitle}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {question.options.map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  onClick={() => handleSelectOption(question.id, opt.id, opt.personaBias)}
                  className="group p-5 rounded-2xl bg-[#221F1C] hover:bg-[#282522] border border-[#3A352F] hover:border-[#C9A227] text-left transition-all duration-200 flex flex-col justify-between space-y-3 active:scale-98"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-[#C9A227]/15 border border-[#C9A227]/30 flex items-center justify-center text-[#C9A227] group-hover:scale-110 transition-transform">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs text-[#A39E93] group-hover:text-[#C9A227] transition-colors">
                      Select →
                    </span>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-white group-hover:text-[#E5C158] transition-colors">
                      {opt.label}
                    </h4>
                    <p className="text-xs text-[#A39E93] leading-relaxed mt-1">
                      {opt.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {currentStep > 0 && (
            <div className="text-center pt-2">
              <button
                onClick={() => setCurrentStep(currentStep - 1)}
                className="text-xs text-[#A39E93] hover:text-white transition-colors"
              >
                ← Back to previous question
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Persona Result Screen */
        <div className="space-y-8 animate-fadeIn">
          {/* Persona Hero Box */}
          <div className="p-6 sm:p-8 rounded-3xl bg-linear-to-b from-[#25211D] to-[#1C1916] border border-[#C9A227]/40 relative overflow-hidden shadow-2xl">
            <div className="absolute top-0 right-0 w-64 h-64 bg-[#C9A227]/10 rounded-full blur-3xl pointer-events-none" />

            <div className="max-w-2xl space-y-3 relative z-10">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C9A227]/20 border border-[#C9A227]/40 text-[#E5C158] text-xs font-bold uppercase tracking-widest">
                <Sparkles className="w-3.5 h-3.5 text-[#C9A227]" />
                <span>Your Audio DNA Profile</span>
              </div>
              <h3 className="text-2xl sm:text-4xl font-normal text-white uppercase font-serif tracking-tight">
                {calculatedPersona.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#E5C158] font-medium font-mono">
                {calculatedPersona.tagline}
              </p>
              <p className="text-xs sm:text-sm text-[#D8D2C5] leading-relaxed">
                {calculatedPersona.description}
              </p>

              {/* Acoustic Traits Chips */}
              <div className="pt-2 flex flex-wrap gap-2">
                {calculatedPersona.acousticTraits.map((trait, i) => (
                  <span
                    key={i}
                    className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] text-white/90 font-mono"
                  >
                    ✓ {trait}
                  </span>
                ))}
              </div>
            </div>

            {/* Actions: Audition in Sound Lab & Retake */}
            <div className="pt-6 mt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Link
                  href={`/experience?tab=lab&track=${calculatedPersona.labPreset.track}&tube=${calculatedPersona.labPreset.tubeAmp ? "true" : "false"}&speaker=${calculatedPersona.labPreset.speakerProfile}`}
                  onClick={() => {
                    if (onCompleteAction) onCompleteAction(calculatedPersona.labPreset);
                  }}
                  className="px-5 py-3 rounded-full bg-[#C9A227] hover:bg-[#B38F1E] text-black font-semibold text-xs flex items-center gap-2 shadow-lg transition-transform active:scale-98"
                >
                  <Radio className="w-4 h-4" />
                  <span>Audition This Signature in Sound Lab</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <button
                onClick={resetQuiz}
                className="text-xs text-[#A39E93] hover:text-white flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retake Sound DNA Quiz</span>
              </button>
            </div>
          </div>

          {/* Matched Real Database Gear */}
          <div className="space-y-4">
            <div>
              <span className="text-[10px] text-[#A39E93] font-mono uppercase tracking-wider block">
                Database Synergy Recommendations
              </span>
              <h4 className="text-lg font-medium text-white mt-0.5">
                Matched Components for {calculatedPersona.title}
              </h4>
            </div>

            {loadingGear ? (
              <div className="py-10 text-center text-xs text-[#A39E93]">
                Matching precision audio gear from database...
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {recommendedGear.map((item) => {
                  const price = item.price_discounted || item.price_mrp;
                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-2xl bg-[#221F1C] border border-[#3A352F] flex flex-col justify-between space-y-3"
                    >
                      <div className="space-y-3">
                        <div className="relative aspect-square w-full rounded-xl bg-[#181614] overflow-hidden p-3 flex items-center justify-center">
                          {item.main_image_url ? (
                            <Image
                              src={item.main_image_url}
                              alt={item.name}
                              fill
                              className="object-contain p-2"
                            />
                          ) : (
                            <Volume2 className="w-12 h-12 text-white/20 m-auto" />
                          )}
                        </div>

                        <div>
                          <span className="text-[10px] text-[#C9A227] font-semibold uppercase">
                            {item.brand_name}
                          </span>
                          <h5 className="text-xs font-semibold text-white leading-tight mt-0.5 line-clamp-1">
                            {item.name}
                          </h5>
                          <p className="text-xs font-semibold text-white mt-1">
                            {formatINR(price)}
                          </p>
                        </div>
                      </div>

                      <div className="pt-2 flex items-center gap-2">
                        <Link
                          href={`/product/${item.slug}`}
                          className="flex-1 py-2 text-center text-[11px] font-medium bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors border border-white/10"
                        >
                          View Specs
                        </Link>
                        <button
                          onClick={() => {
                            soundLab.triggerHaptic([20, 40, 20]);
                            addItem({
                              productId: item.id,
                              name: item.name,
                              price,
                              image: item.main_image_url || undefined,
                            });
                            toast.success(`${item.name} added to your cart!`);
                          }}
                          className="p-2 bg-[#C9A227] hover:bg-[#B38F1E] text-black rounded-full transition-transform active:scale-95"
                          title="Add to Cart"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
