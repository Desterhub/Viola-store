"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  ShieldCheck,
  Award,
  CheckCircle2,
  Printer,
  X,
  Volume2,
  Clock,
  Sparkles,
  Disc,
  Compass,
  FileCheck,
} from "lucide-react";
import { soundLab } from "@/components/experience/SoundLabAudioEngine";

interface OrderItem {
  id: string;
  name_snapshot: string;
  variant_label?: string;
  unit_price: number;
  qty: number;
  image_snapshot: string;
}

interface CertificateOrder {
  id: string;
  order_number: number;
  placed_at: string;
  shipping_address?: {
    name?: string;
    city?: string;
    state?: string;
  };
  order_items: OrderItem[];
}

interface CertificateModalProps {
  order: CertificateOrder | null;
  onClose: () => void;
}

export function CertificateModal({ order, onClose }: CertificateModalProps) {
  const [activeTab, setActiveTab] = useState<"certificate" | "burnin" | "checklist">("certificate");

  if (!order) return null;

  const certificateNumber = `VIOLA-CERT-${order.order_number}-${order.id.slice(0, 6).toUpperCase()}`;
  const ownerName = order.shipping_address?.name || "Distinguished Audiophile";
  const issueDate = new Date(order.placed_at).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const handlePrint = () => {
    soundLab.triggerHaptic([20, 40, 20]);
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-[#FCFAF6] border border-[#C9A227]/40 rounded-3xl shadow-2xl overflow-hidden my-auto text-[#181614]">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EBE5DB] bg-[#181614] text-white">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-[#C9A227]" />
            <div>
              <h2 className="text-sm font-semibold tracking-wide text-[#F3F4F6]">
                VIOLA Official Certificate & Calibration
              </h2>
              <p className="text-[10px] text-[#A89E90] uppercase tracking-wider font-mono">
                {certificateNumber}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="p-1.5 rounded-full hover:bg-white/10 text-[#C9A227] transition-colors"
              title="Print Certificate"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                soundLab.triggerHaptic(12);
                onClose();
              }}
              className="p-1.5 rounded-full hover:bg-white/10 text-white/80 transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center border-b border-[#EBE5DB] bg-[#F9F7F3] px-6 text-xs font-medium">
          <button
            onClick={() => {
              soundLab.triggerHaptic(12);
              setActiveTab("certificate");
            }}
            className={`py-3 px-3 border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === "certificate"
                ? "border-[#C9A227] text-[#181614] font-semibold"
                : "border-transparent text-[#736E67] hover:text-[#181614]"
            }`}
          >
            <FileCheck className="w-3.5 h-3.5 text-[#C9A227]" />
            <span>Certificate of Authenticity</span>
          </button>
          <button
            onClick={() => {
              soundLab.triggerHaptic(12);
              setActiveTab("burnin");
            }}
            className={`py-3 px-3 border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === "burnin"
                ? "border-[#C9A227] text-[#181614] font-semibold"
                : "border-transparent text-[#736E67] hover:text-[#181614]"
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-[#C9A227]" />
            <span>Burn-In Protocol</span>
          </button>
          <button
            onClick={() => {
              soundLab.triggerHaptic(12);
              setActiveTab("checklist");
            }}
            className={`py-3 px-3 border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === "checklist"
                ? "border-[#C9A227] text-[#181614] font-semibold"
                : "border-transparent text-[#736E67] hover:text-[#181614]"
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-[#C9A227]" />
            <span>Room Tuning & Tracks</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 max-h-[75vh] overflow-y-auto space-y-6">
          {activeTab === "certificate" && (
            <div className="space-y-6">
              {/* Luxury Certificate Card */}
              <div className="relative p-7 sm:p-9 rounded-2xl bg-white border-2 border-[#C9A227]/40 shadow-sm text-center space-y-5 overflow-hidden">
                {/* Background Watermark */}
                <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none select-none">
                  <span className="font-serif text-9xl font-bold tracking-widest">VIOLA</span>
                </div>

                <div className="space-y-1">
                  <p className="text-[10px] uppercase font-bold tracking-[0.25em] text-[#C9A227]">
                    Official Certificate of Authenticity
                  </p>
                  <h3 className="text-xl sm:text-2xl font-serif font-medium text-[#181614]">
                    VIOLA ACOUSTIC LABORATORY
                  </h3>
                  <div className="w-16 h-0.5 bg-[#C9A227] mx-auto rounded-full mt-2" />
                </div>

                <p className="text-xs text-[#524E48] max-w-md mx-auto leading-relaxed">
                  This document certifies that the precision sound equipment specified herein is 100% genuine, factory-authorized, and registered under the VIOLA High-Fidelity Warranty Registry.
                </p>

                {/* Registration Details */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 bg-[#FBF9F5] rounded-xl border border-[#EBE5DB] text-left text-xs">
                  <div>
                    <span className="text-[10px] text-[#8C8270] uppercase block">Owner</span>
                    <span className="font-semibold text-[#181614] truncate block">{ownerName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#8C8270] uppercase block">Registration Date</span>
                    <span className="font-semibold text-[#181614] block">{issueDate}</span>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <span className="text-[10px] text-[#8C8270] uppercase block">Warranty Coverage</span>
                    <span className="font-semibold text-[#15803D] flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> 2-Year Official
                    </span>
                  </div>
                </div>

                {/* Certified Gear Table */}
                <div className="space-y-2 text-left">
                  <span className="text-[10px] font-bold text-[#8C8270] uppercase tracking-wider block">
                    Certified Acoustic Assets
                  </span>
                  <div className="space-y-2">
                    {order.order_items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-2.5 bg-[#F9F7F3] rounded-xl border border-[#EBE5DB] text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <CheckCircle2 className="w-4 h-4 text-[#C9A227] shrink-0" />
                          <div>
                            <p className="font-medium text-[#181614]">{item.name_snapshot}</p>
                            <p className="text-[10px] text-[#736E67]">
                              SKU Registered • Authorized Stock
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-[#8C8270]">Qty: {item.qty}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Wax Seal & Signature Block */}
                <div className="pt-4 flex items-center justify-between border-t border-[#EBE5DB] text-left text-[11px]">
                  <div>
                    <p className="font-serif italic text-[#181614]">Authorized Acoustic Officer</p>
                    <p className="text-[10px] text-[#8C8270]">VIOLA Sound Verification Board</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-full border-2 border-[#C9A227] flex items-center justify-center bg-[#FCFAF6] text-[#C9A227] shadow-xs">
                      <Award className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#C9A227]">
                      Verified Authentic
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "burnin" && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-[#181614]">
                  Speaker & Transducer Burn-In Schedule
                </h3>
                <p className="text-xs text-[#736E67] mt-0.5">
                  Audiophile transducers utilize specialized driver suspensions and crossover capacitors that require progressive mechanical acclimation.
                </p>
              </div>

              {/* 3 Step Timeline */}
              <div className="space-y-3.5">
                <div className="p-4 rounded-2xl bg-white border border-[#EBE5DB] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#181614] flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-[#FEF3C7] text-[#92400E] inline-flex items-center justify-center text-xs">
                        1
                      </span>
                      <span>Phase 1: Initial Suspension Relaxation (0–15 Hours)</span>
                    </span>
                    <span className="text-[10px] font-semibold text-[#8C8270]">Soft 60–65 dB</span>
                  </div>
                  <p className="text-xs text-[#524E48] leading-relaxed">
                    Play moderate, acoustic music (acoustic guitars, soft jazz, classical trios). Avoid heavy synth-bass sweeps. This allows the rubber surrounds and spider dampers to loosen naturally without micro-tearing.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-[#EBE5DB] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#181614] flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-[#DBEAFE] text-[#1D4ED8] inline-flex items-center justify-center text-xs">
                        2
                      </span>
                      <span>Phase 2: Dynamic Harmonic Conditioning (15–40 Hours)</span>
                    </span>
                    <span className="text-[10px] font-semibold text-[#8C8270]">Dynamic 70–75 dB</span>
                  </div>
                  <p className="text-xs text-[#524E48] leading-relaxed">
                    Broaden frequency playback to full symphonies, brass ensembles, and vocal records. Transients will begin sounding significantly more open and three-dimensional.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-[#EBE5DB] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#181614] flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-[#DCFCE7] text-[#15803D] inline-flex items-center justify-center text-xs">
                        3
                      </span>
                      <span>Phase 3: Mature Sonic Sweet Spot (40+ Hours)</span>
                    </span>
                    <span className="text-[10px] font-semibold text-[#15803D]">Fully Matured</span>
                  </div>
                  <p className="text-xs text-[#524E48] leading-relaxed">
                    Crossover capacitors have formed optimal dielectric stability. Bass tightens, mid-range grain disappears, and the high frequencies shimmer with lifelike clarity.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "checklist" && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-[#181614]">
                  Room Tuning Checklist & Reference Test Tracks
                </h3>
                <p className="text-xs text-[#736E67] mt-0.5">
                  Follow these acoustic best practices to unlock the master fidelity intended by the sound engineer.
                </p>
              </div>

              {/* Room Checklist */}
              <div className="p-4 rounded-2xl bg-white border border-[#EBE5DB] space-y-2.5">
                <span className="text-[10px] font-bold text-[#8C8270] uppercase tracking-wider block">
                  Acoustic Setup Checklist
                </span>
                <ul className="space-y-2 text-xs text-[#524E48]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                    <span><strong>Equilateral Triangle:</strong> Form an exact triangle between left speaker, right speaker, and your listening ear position.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                    <span><strong>Boundary Clearance:</strong> Maintain at least 30–50 cm between rear speaker ports and room walls to prevent boomy bass standing waves.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                    <span><strong>Toe-In Angle:</strong> Angle speakers 10°–15° inward towards the primary listening seat for pinpoint vocal center-imaging.</span>
                  </li>
                </ul>
              </div>

              {/* Reference Audio Test Tracks */}
              <div className="p-4 rounded-2xl bg-white border border-[#EBE5DB] space-y-2.5">
                <span className="text-[10px] font-bold text-[#8C8270] uppercase tracking-wider block">
                  Curated Reference Test Tracks
                </span>
                <div className="space-y-2">
                  {[
                    {
                      title: "Aja",
                      artist: "Steely Dan",
                      focus: "Drum Transients & Dynamic Headroom",
                    },
                    {
                      title: "So What",
                      artist: "Miles Davis",
                      focus: "Double Bass Timbre & Brass Openness",
                    },
                    {
                      title: "Spanish Harlem",
                      artist: "Rebecca Pidgeon",
                      focus: "Micro-Vocal Detail & Spatial Holography",
                    },
                    {
                      title: "Time",
                      artist: "Hans Zimmer",
                      focus: "Sub-Bass Pressurization & Layering",
                    },
                  ].map((tr, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 rounded-xl bg-[#FBF9F5] border border-[#EBE5DB] text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <Disc className="w-3.5 h-3.5 text-[#C9A227]" />
                        <div>
                          <span className="font-semibold text-[#181614]">{tr.title}</span>
                          <span className="text-[#736E67]"> — {tr.artist}</span>
                        </div>
                      </div>
                      <span className="text-[10px] text-[#8C8270] bg-white px-2 py-0.5 rounded border border-[#EBE5DB]">
                        {tr.focus}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#EBE5DB] bg-[#F9F7F3] flex items-center justify-between">
          <button
            onClick={handlePrint}
            className="h-10 px-5 bg-white border border-[#181614] hover:bg-[#F9FAFB] text-[#181614] rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Official Certificate</span>
          </button>
          <button
            onClick={onClose}
            className="h-10 px-6 bg-[#181614] text-white hover:bg-black rounded-full text-xs font-semibold transition-colors"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
}
