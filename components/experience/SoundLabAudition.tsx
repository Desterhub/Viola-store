"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Play,
  Pause,
  Volume2,
  Sliders,
  Sparkles,
  Zap,
  Radio,
  ArrowRight,
  Disc,
  ShoppingBag,
  Layers,
  Vibrate,
} from "lucide-react";
import { soundLab } from "./SoundLabAudioEngine";
import { AnalogVUMeter } from "./AnalogVUMeter";
import { useCart } from "@/hooks/useCart";
import { formatINR } from "@/lib/utils/currency";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

interface RealGearItem {
  id: string;
  name: string;
  slug: string;
  price_mrp: number;
  price_discounted: number | null;
  main_image_url: string | null;
  brand_name: string;
  category_slug: string;
}

interface TrackItem {
  id: string;
  title: string;
  artist: string;
  genre: "jazz" | "classical" | "vinyl" | "bass";
  highlights: string;
  frequencyRange: string;
  testMetric: string;
  targetAcoustic: string;
}

const AUDIOPHILE_TRACKS: TrackItem[] = [
  {
    id: "jazz",
    title: "Kind of Blue (Master Cut)",
    artist: "Miles Davis Quintet",
    genre: "jazz",
    highlights: "Brass transients, brushed snare, and upright acoustic bass realism",
    frequencyRange: "120 Hz — 14 kHz",
    testMetric: "Acoustic Timbre & Transients",
    targetAcoustic: "Natural Vocal & Brass Warmth",
  },
  {
    id: "classical",
    title: "Clair de Lune & Debussy",
    artist: "London Philharmonic Orchestra",
    genre: "classical",
    highlights: "Full symphonic dynamic range from whisper to crescendo",
    frequencyRange: "40 Hz — 18 kHz",
    testMetric: "Symphonic Staging & Headroom",
    targetAcoustic: "Instrument Layering & Separation",
  },
  {
    id: "vinyl",
    title: "Dreams (Original Master)",
    artist: "Fleetwood Mac",
    genre: "vinyl",
    highlights: "Warm analog midrange presence and authentic vinyl texture",
    frequencyRange: "60 Hz — 12 kHz",
    testMetric: "Phono & Tube Harmonics",
    targetAcoustic: "Analog Vinyl Surface Depth",
  },
  {
    id: "bass",
    title: "Interstellar Cinematic Suite",
    artist: "Hans Zimmer & London Voices",
    genre: "bass",
    highlights: "30Hz organ pedals and sub-bass atmospheric weight",
    frequencyRange: "20 Hz — 120 Hz",
    testMetric: "Sub-Bass Cone Excursion",
    targetAcoustic: "Subterranean Sub-Acoustic Punch",
  },
];

export function SoundLabAudition() {
  const searchParams = useSearchParams();
  const paramSpeaker = searchParams.get("speaker");
  const addItem = useCart((state) => state.addItem);
  const supabase = createClient();

  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedTrack, setSelectedTrack] = useState<TrackItem>(AUDIOPHILE_TRACKS[0]);

  // Acoustic DSP Filters
  const [tubeAmp, setTubeAmp] = useState(false);
  const [speakerProfile, setSpeakerProfile] = useState<"bookshelf" | "tower">(
    paramSpeaker === "bookshelf" ? "bookshelf" : "tower"
  );
  const [subwooferActive, setSubwooferActive] = useState(true);
  const [volume, setVolume] = useState(0.8);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [bassPulse, setBassPulse] = useState(0);

  // Meter & Canvas state
  const [metrics, setMetrics] = useState({ leftVU: -20, rightVU: -20 });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<number | null>(null);

  // Real database gear for live signal chain
  const [dbGear, setDbGear] = useState<RealGearItem[]>([]);

  useEffect(() => {
    async function loadDbGear() {
      try {
        const { data, error } = await supabase
          .from("products")
          .select("id, name, slug, price_mrp, price_discounted, main_image_url, category:categories!inner(slug), brand:brands(name)")
          .eq("status", "published");

        if (error) throw error;

        const mapped: RealGearItem[] = (data || []).map((p: any) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          price_mrp: p.price_mrp,
          price_discounted: p.price_discounted,
          main_image_url: p.main_image_url,
          brand_name: p.brand?.name || "Audiophile",
          category_slug: p.category?.slug || "speakers",
        }));

        setDbGear(mapped);
      } catch (err) {
        console.error("Failed to load gear for SoundLab:", err);
      }
    }
    loadDbGear();
  }, [supabase]);

  // Derive active gear
  const activeAmp = dbGear.find((g) => g.category_slug === "amplifiers") || {
    id: "ea96e89f-c1ee-49c5-a599-0502c5b49de3",
    name: "PM7000N Integrated Amplifier",
    slug: "marantz-pm7000n-integrated-amplifier",
    price_mrp: 135000,
    price_discounted: 125000,
    main_image_url: "/images/demo/marantz-pm7000n.jpg",
    brand_name: "Marantz",
    category_slug: "amplifiers",
  };

  const activeSpeaker =
    speakerProfile === "bookshelf"
      ? dbGear.find((g) => g.slug.includes("bookshelf") || g.slug.includes("meta")) || {
          id: "4b4d37fc-b529-4587-b92f-4cc6f99348d3",
          name: "LS50 Meta Bookshelf Speakers",
          slug: "kef-ls50-meta-bookshelf-speakers",
          price_mrp: 120000,
          price_discounted: 110000,
          main_image_url: "/images/demo/kef-ls50-meta.jpg",
          brand_name: "KEF",
          category_slug: "speakers",
        }
      : dbGear.find((g) => g.slug.includes("floor") || g.slug.includes("603")) || {
          id: "7f694f09-83be-4617-85f7-52a36042c571",
          name: "603 S3 Floor-standing Speakers",
          slug: "bowers-wilkins-603-s3-floor-standing-speakers",
          price_mrp: 210000,
          price_discounted: 185000,
          main_image_url: "/images/demo/bw-603-s3.jpg",
          brand_name: "Bowers & Wilkins",
          category_slug: "speakers",
        };

  const activeSub = dbGear.find((g) => g.category_slug === "subwoofers") || {
    id: "58d11f54-d772-42e3-be22-a0db5a751f07",
    name: "SB-1000 Pro Subwoofer",
    slug: "svs-sb1000-pro-subwoofer",
    price_mrp: 82000,
    price_discounted: 75000,
    main_image_url: "/images/demo/svs-sb1000-pro.jpg",
    brand_name: "SVS",
    category_slug: "subwoofers",
  };

  // Toggle playback
  const togglePlay = () => {
    // Immediate synchronous Safari Web Audio hardware unlock
    soundLab.unlockAudio();
    soundLab.triggerHaptic(isPlaying ? 15 : [20, 35, 20]);

    if (!isPlaying) {
      soundLab.start(selectedTrack.genre);
      soundLab.setTubeAmp(tubeAmp);
      soundLab.setSpeakerProfile(speakerProfile);
      soundLab.setSubwooferActive(subwooferActive);
      soundLab.setVolume(volume);
      setIsPlaying(true);
      toast.success(`Playing: ${selectedTrack.title}`);
    } else {
      soundLab.stop();
      setIsPlaying(false);
      toast.info("Audition paused");
    }
  };

  const changeTrack = (track: TrackItem) => {
    soundLab.unlockAudio();
    soundLab.triggerHaptic(18);
    setSelectedTrack(track);
    if (isPlaying) {
      soundLab.start(track.genre);
    }
    toast.success(`Switched track to: ${track.title}`);
  };

  // Real-time animation loop for VU meters & Canvas FFT spectrum
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");

    const renderLoop = () => {
      const data = soundLab.getAcousticMetrics();
      setMetrics({ leftVU: data.leftVU, rightVU: data.rightVU });
      setBassPulse(data.subBassEnergy);

      // Draw Gold Audio Spectrum on Canvas
      if (ctx && canvas && data.frequencyData.length > 0) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const width = canvas.width;
        const height = canvas.height;
        const barCount = 48;
        const barWidth = (width / barCount) * 0.7;
        const gap = (width / barCount) * 0.3;

        for (let i = 0; i < barCount; i++) {
          const value = data.frequencyData[i * 2] || 0;
          const percent = value / 255;
          const barHeight = Math.max(4, percent * height * 0.85);

          const x = i * (barWidth + gap);
          const y = height - barHeight;

          // Gold Gradient for luxury VIOLA aesthetics
          const grad = ctx.createLinearGradient(0, height, 0, 0);
          grad.addColorStop(0, "#8C6F1B");
          grad.addColorStop(0.6, "#C9A227");
          grad.addColorStop(1, "#F5DE88");

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, barHeight, [3, 3, 0, 0]);
          ctx.fill();
        }
      }

      animRef.current = requestAnimationFrame(renderLoop);
    };

    animRef.current = requestAnimationFrame(renderLoop);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  return (
    <div className="space-y-8">
      {/* Top Console: Playing Status & Track Picker */}
      <div className="bg-[#181614] rounded-3xl p-6 sm:p-8 text-white border border-[#2D2822] shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A] animate-pulse" />
              <span className="text-[10px] font-bold tracking-widest text-[#E5C158] uppercase">
                Acoustic Audition Engine
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-medium tracking-tight mt-1">
              Virtual Sound Stage Simulator
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Mobile Device Haptic Bass Rumble Toggle */}
            <button
              onClick={() => {
                const next = !hapticsEnabled;
                setHapticsEnabled(next);
                soundLab.setHapticsEnabled(next);
                soundLab.triggerHaptic(next ? [15, 30, 20] : 15);
                toast.success(
                  next
                    ? "Haptic Bass Rumble: ON (Phone will vibrate with sub-bass hits)"
                    : "Haptic Bass Rumble: OFF"
                );
              }}
              className={`px-3.5 py-2.5 rounded-full text-xs font-semibold flex items-center justify-center gap-2 transition-all border ${
                hapticsEnabled
                  ? "bg-[#C9A227]/15 border-[#C9A227] text-[#E5C158] shadow-sm"
                  : "bg-white/5 border-white/10 text-white/50 hover:bg-white/10"
              }`}
              title="Vibrate mobile phone in sync with real sub-bass frequencies"
            >
              <Vibrate
                className={`w-4 h-4 transition-transform ${
                  hapticsEnabled && isPlaying && bassPulse > 0.38
                    ? "text-[#C9A227] scale-125 animate-pulse"
                    : hapticsEnabled
                    ? "text-[#E5C158]"
                    : "text-white/40"
                }`}
              />
              <span className="hidden sm:inline">HAPTIC BASS:</span>
              <span className="font-bold">{hapticsEnabled ? "ON" : "OFF"}</span>
            </button>

            {/* Master Play/Pause Button */}
            <button
              onClick={togglePlay}
              className={`px-6 py-3 rounded-full text-xs font-semibold flex items-center justify-center gap-2.5 transition-all shadow-xl active:scale-98 ${
                isPlaying
                  ? "bg-[#DC2626] hover:bg-[#B91C1C] text-white"
                  : "bg-[#C9A227] hover:bg-[#B38F1E] text-black font-bold"
              }`}
            >
              {isPlaying ? (
                <>
                  <Pause className="w-4 h-4 fill-white" />
                  <span>PAUSE AUDITION</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-black" />
                  <span>START SOUND AUDITION</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 4 Track Selector Cards with Distinct Acoustic Test Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {AUDIOPHILE_TRACKS.map((t) => (
            <button
              key={t.id}
              onClick={() => changeTrack(t)}
              className={`p-3.5 rounded-2xl text-left border transition-all flex flex-col justify-between ${
                selectedTrack.id === t.id
                  ? "bg-[#C9A227]/15 border-[#C9A227] text-white shadow-md ring-1 ring-[#C9A227]"
                  : "bg-white/5 border-white/10 hover:bg-white/10 text-white/70"
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-[10px] text-[#A39E93] mb-1 font-mono uppercase">
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-[#E5C158] font-bold">
                    {t.genre}
                  </span>
                  <span className="text-[10px] text-[#A39E93]">{t.frequencyRange}</span>
                </div>
                <p className="text-xs font-semibold text-white truncate mt-1">{t.title}</p>
                <p className="text-[11px] text-[#D8D2C5] truncate">{t.artist}</p>
              </div>

              <div className="pt-2 mt-2 border-t border-white/10 space-y-0.5">
                <span className="text-[10px] text-[#E5C158] font-medium block">
                  {t.testMetric}
                </span>
                <span className="text-[10px] text-[#A39E93] line-clamp-1">
                  {t.targetAcoustic}
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Selected Track Detailed Acoustic Guide */}
        <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start sm:items-center gap-2">
            <span className="px-2 py-0.5 rounded-full bg-[#C9A227]/20 text-[#E5C158] text-[10px] font-bold uppercase shrink-0">
              Active Acoustic Benchmark
            </span>
            <span className="text-white font-medium">
              {selectedTrack.title} ({selectedTrack.genre.toUpperCase()})
            </span>
            <span className="hidden md:inline text-[#A39E93]">—</span>
            <span className="text-[11px] text-[#D8D2C5]">
              {selectedTrack.highlights}
            </span>
          </div>
          <span className="text-[10px] text-[#C9A227] font-mono shrink-0">
            Target Passband: {selectedTrack.frequencyRange}
          </span>
        </div>
      </div>

      {/* Dual Analog VU Meters Display */}
      <AnalogVUMeter
        leftLevel={isPlaying ? metrics.leftVU : -20}
        rightLevel={isPlaying ? metrics.rightVU : -20}
        isActive={isPlaying}
      />

      {/* Real-time Spectrum Canvas Visualizer */}
      <div className="bg-[#181614] rounded-3xl p-6 border border-[#2D2822] shadow-xl text-white space-y-3">
        <div className="flex items-center justify-between text-xs text-[#A39E93]">
          <span className="font-mono text-[10px] tracking-wider uppercase">
            Real-Time Fast Fourier Transform (FFT) Frequency Spectrum
          </span>
          <span className="text-[#C9A227] font-mono text-[10px]">20 Hz — 20 kHz</span>
        </div>
        <div className="w-full h-24 sm:h-32 bg-[#121110] rounded-2xl p-2 border border-white/5 flex items-center justify-center">
          <canvas
            ref={canvasRef}
            width={720}
            height={120}
            className="w-full h-full object-contain"
          />
        </div>
      </div>

      {/* Interactive Acoustic Filters (Tube vs Solid State, Bookshelf vs Tower, Subwoofer) */}
      <div className="bg-[#F9F7F3] rounded-3xl p-6 sm:p-8 border border-[#EBE5DB] space-y-6">
        <div>
          <span className="text-[10px] font-bold text-[#8C8270] uppercase tracking-wider block">
            Acoustic Signal Processing (DSP)
          </span>
          <h3 className="text-lg font-medium text-[#181614] mt-0.5">
            Test Hardware Sound Differences in Real-Time
          </h3>
          <p className="text-xs text-[#736E67] mt-1 max-w-xl">
            Toggle amplification topologies and speaker cabinets below while the track plays to hear
            the physical acoustic changes instantly.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Filter 1: Solid State vs Tube Amp */}
          <div className="bg-white p-4 rounded-2xl border border-[#E5E7EB] space-y-3">
            <span className="text-xs font-semibold text-[#181614] block">Amplifier Topology</span>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F3F4F6] rounded-xl text-xs font-medium">
              <button
                onClick={() => {
                  setTubeAmp(false);
                  soundLab.setTubeAmp(false);
                  toast.success("Solid-State Amp Mode: Fast transients & low THD");
                }}
                className={`py-2 rounded-lg transition-all ${
                  !tubeAmp ? "bg-white text-black shadow-xs font-bold" : "text-[#6B7280]"
                }`}
              >
                Solid-State
              </button>
              <button
                onClick={() => {
                  setTubeAmp(true);
                  soundLab.setTubeAmp(true);
                  toast.success("Tube Amp Mode: 2nd-order warm harmonics engaged");
                }}
                className={`py-2 rounded-lg transition-all ${
                  tubeAmp ? "bg-[#C9A227] text-black shadow-xs font-bold" : "text-[#6B7280]"
                }`}
              >
                Vacuum Tube
              </button>
            </div>
            <p className="text-[11px] text-[#736E67]">
              {tubeAmp
                ? "Lush 2nd-order analog harmonics with gentle musical soft-clipping."
                : "Ultra-fast transient response, pinpoint precision, and zero coloration."}
            </p>
          </div>

          {/* Filter 2: Bookshelf vs Floor-standing Tower */}
          <div className="bg-white p-4 rounded-2xl border border-[#E5E7EB] space-y-3">
            <span className="text-xs font-semibold text-[#181614] block">Speaker Form Factor</span>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F3F4F6] rounded-xl text-xs font-medium">
              <button
                onClick={() => {
                  setSpeakerProfile("bookshelf");
                  soundLab.setSpeakerProfile("bookshelf");
                  toast.success("Bookshelf Profile: Focused stereo imaging & clarity");
                }}
                className={`py-2 rounded-lg transition-all ${
                  speakerProfile === "bookshelf"
                    ? "bg-white text-black shadow-xs font-bold"
                    : "text-[#6B7280]"
                }`}
              >
                Bookshelf
              </button>
              <button
                onClick={() => {
                  setSpeakerProfile("tower");
                  soundLab.setSpeakerProfile("tower");
                  toast.success("Tower Profile: Expansive soundstage & deep lower-mids");
                }}
                className={`py-2 rounded-lg transition-all ${
                  speakerProfile === "tower"
                    ? "bg-white text-black shadow-xs font-bold"
                    : "text-[#6B7280]"
                }`}
              >
                Tower
              </button>
            </div>
            <p className="text-[11px] text-[#736E67]">
              {speakerProfile === "tower"
                ? "Massive soundstage with visceral chest-pounding scale."
                : "Focused near-field imaging with surgical vocal positioning."}
            </p>
          </div>

          {/* Filter 3: Subwoofer Crossover & Mobile Haptic Rumble */}
          <div className="bg-white p-4 rounded-2xl border border-[#E5E7EB] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#181614] block">Subwoofer Low-Pass</span>
              <span className="text-[10px] text-[#C9A227] font-semibold flex items-center gap-1">
                <Vibrate
                  className={`w-3.5 h-3.5 ${
                    isPlaying && subwooferActive && hapticsEnabled && bassPulse > 0.38
                      ? "text-[#C9A227] animate-bounce"
                      : "text-gray-400"
                  }`}
                />
                <span>{subwooferActive && hapticsEnabled ? "Haptic Buzz ON" : "Haptic Muted"}</span>
              </span>
            </div>
            <button
              onClick={() => {
                const next = !subwooferActive;
                setSubwooferActive(next);
                soundLab.setSubwooferActive(next);
                soundLab.triggerHaptic(next ? [20, 40, 20] : 15);
                toast.success(
                  next
                    ? "Subwoofer Engaged: Sub-bass haptic rumble activated in hand"
                    : "Subwoofer Bypassed (2.0 Stereo Mode)"
                );
              }}
              className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold transition-all border ${
                subwooferActive
                  ? "bg-[#181614] text-[#E5C158] border-[#C9A227] shadow-xs"
                  : "bg-[#F3F4F6] text-[#736E67] border-transparent"
              }`}
            >
              {subwooferActive ? "SUBWOOFER ENGAGED (80Hz)" : "SUBWOOFER OFF (2.0)"}
            </button>
            <p className="text-[11px] text-[#736E67]">
              {subwooferActive
                ? "Pressurizes 20Hz-85Hz sub-frequencies with physical phone motor buzz."
                : "Standard 2.0 stereo mode; deep sub-bass vibration is muted."}
            </p>
          </div>
        </div>

          {/* Tactile Master Volume Dial */}
          <div className="pt-2 flex items-center justify-between gap-4 max-w-sm">
            <span className="text-xs font-semibold text-[#181614] flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-[#C9A227]" />
              <span>Master Gain</span>
            </span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                setVolume(val);
                soundLab.setVolume(val);
              }}
              className="flex-1 accent-[#C9A227] cursor-pointer"
            />
            <span className="text-xs font-mono font-bold text-[#181614] w-10 text-right">
              {Math.round(volume * 100)}%
            </span>
          </div>
        </div>

        {/* Live Database Hardware In Audition Signal Chain */}
        <div className="bg-[#181614] rounded-3xl p-6 sm:p-8 border border-[#2D2822] shadow-xl text-white space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-[#C9A227]/20 text-[#E5C158] text-[10px] font-bold uppercase tracking-wider">
                  Real Store Inventory
                </span>
                <span className="text-xs text-[#A39E93]">Hardware In Signal Chain</span>
              </div>
              <h3 className="text-lg font-medium text-white mt-1">
                Auditioned Products Available to Order
              </h3>
            </div>
            <Link
              href={`/experience?tab=rig-builder&productId=${activeSpeaker.id}`}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-full text-xs font-medium border border-white/10 transition-colors shrink-0"
            >
              <Layers className="w-3.5 h-3.5 text-[#C9A227]" />
              <span>Pair in Rig Builder</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#C9A227]" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Active Amp Card */}
            <div className="bg-[#221F1C] p-4 rounded-2xl border border-[#3A352F] flex flex-col justify-between space-y-3">
              <div className="flex items-center gap-3">
                <div className="relative w-14 h-14 bg-white rounded-xl overflow-hidden shrink-0 border border-white/10">
                  <Image
                    src={activeAmp.main_image_url || "/images/demo/marantz-pm7000n.jpg"}
                    alt={activeAmp.name}
                    fill
                    className="object-contain p-1"
                  />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] text-[#C9A227] font-semibold uppercase tracking-wider block">
                    {tubeAmp ? "Simulated Tube Amp" : "Active Solid-State Amp"}
                  </span>
                  <p className="text-xs font-semibold text-white truncate">{activeAmp.name}</p>
                  <p className="text-xs font-bold text-[#E5C158] mt-0.5">
                    {formatINR(activeAmp.price_discounted || activeAmp.price_mrp)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1 border-t border-white/5">
                <Link
                  href={`/product/${activeAmp.slug}`}
                  className="flex-1 py-1.5 px-3 rounded-lg bg-white/5 hover:bg-white/10 text-center text-[11px] text-[#D8D2C5] transition-colors"
                >
                  View Amp
                </Link>
                <button
                  onClick={() => {
                    addItem({
                      productId: activeAmp.id,
                      name: activeAmp.name,
                      price: activeAmp.price_discounted || activeAmp.price_mrp,
                      image: activeAmp.main_image_url || undefined,
                    });
                    toast.success(`${activeAmp.name} added to your cart!`);
                  }}
                  className="py-1.5 px-3 rounded-lg bg-[#111111] hover:bg-black text-[11px] text-[#C9A227] font-semibold border border-[#C9A227]/40 flex items-center gap-1 shadow-sm"
                >
                  <ShoppingBag className="w-3 h-3" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            {/* Active Speaker Card */}
            <div className="bg-[#221F1C] p-4 rounded-2xl border border-[#3A352F] flex flex-col justify-between space-y-3">
              <div className="flex items-center gap-3">
                <div className="relative w-14 h-14 bg-white rounded-xl overflow-hidden shrink-0 border border-white/10">
                  <Image
                    src={activeSpeaker.main_image_url || "/images/demo/bw-603-s3.jpg"}
                    alt={activeSpeaker.name}
                    fill
                    className="object-contain p-1"
                  />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] text-[#C9A227] font-semibold uppercase tracking-wider block">
                    {speakerProfile === "tower" ? "Active Tower Speaker" : "Active Bookshelf Speaker"}
                  </span>
                  <p className="text-xs font-semibold text-white truncate">{activeSpeaker.name}</p>
                  <p className="text-xs font-bold text-[#E5C158] mt-0.5">
                    {formatINR(activeSpeaker.price_discounted || activeSpeaker.price_mrp)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1 border-t border-white/5">
                <Link
                  href={`/product/${activeSpeaker.slug}`}
                  className="flex-1 py-1.5 px-3 rounded-lg bg-white/5 hover:bg-white/10 text-center text-[11px] text-[#D8D2C5] transition-colors"
                >
                  View Speaker
                </Link>
                <button
                  onClick={() => {
                    addItem({
                      productId: activeSpeaker.id,
                      name: activeSpeaker.name,
                      price: activeSpeaker.price_discounted || activeSpeaker.price_mrp,
                      image: activeSpeaker.main_image_url || undefined,
                    });
                    toast.success(`${activeSpeaker.name} added to your cart!`);
                  }}
                  className="py-1.5 px-3 rounded-lg bg-[#111111] hover:bg-black text-[11px] text-[#C9A227] font-semibold border border-[#C9A227]/40 flex items-center gap-1 shadow-sm"
                >
                  <ShoppingBag className="w-3 h-3" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            {/* Active Subwoofer Card */}
            <div className="bg-[#221F1C] p-4 rounded-2xl border border-[#3A352F] flex flex-col justify-between space-y-3">
              <div className="flex items-center gap-3">
                <div className="relative w-14 h-14 bg-white rounded-xl overflow-hidden shrink-0 border border-white/10">
                  <Image
                    src={activeSub.main_image_url || "/images/demo/svs-sb1000-pro.jpg"}
                    alt={activeSub.name}
                    fill
                    className="object-contain p-1"
                  />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] text-[#C9A227] font-semibold uppercase tracking-wider block">
                    {subwooferActive ? "Active Subwoofer" : "Subwoofer (Bypassed)"}
                  </span>
                  <p className="text-xs font-semibold text-white truncate">{activeSub.name}</p>
                  <p className="text-xs font-bold text-[#E5C158] mt-0.5">
                    {formatINR(activeSub.price_discounted || activeSub.price_mrp)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1 border-t border-white/5">
                <Link
                  href={`/product/${activeSub.slug}`}
                  className="flex-1 py-1.5 px-3 rounded-lg bg-white/5 hover:bg-white/10 text-center text-[11px] text-[#D8D2C5] transition-colors"
                >
                  View Subwoofer
                </Link>
                <button
                  onClick={() => {
                    addItem({
                      productId: activeSub.id,
                      name: activeSub.name,
                      price: activeSub.price_discounted || activeSub.price_mrp,
                      image: activeSub.main_image_url || undefined,
                    });
                    toast.success(`${activeSub.name} added to your cart!`);
                  }}
                  className="py-1.5 px-3 rounded-lg bg-[#111111] hover:bg-black text-[11px] text-[#C9A227] font-semibold border border-[#C9A227]/40 flex items-center gap-1 shadow-sm"
                >
                  <ShoppingBag className="w-3 h-3" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
