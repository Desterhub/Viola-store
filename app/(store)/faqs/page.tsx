import React from "react";
import { Metadata } from "next";
import { ContentPageShell } from "@/components/store/ContentPageShell";

export const metadata: Metadata = {
  title: "Frequently Asked Questions | VIOLA Audio",
  description: "Find answers regarding audio gear, warranty, shipping, and setup.",
};

const FAQS = [
  {
    q: "Are all products sold on VIOLA 100% genuine with authorized warranty?",
    a: "Yes, without exception. VIOLA is an authorized direct retail partner for every brand represented in our catalog. All products ship factory-sealed with official Indian distributor warranties and GST tax invoices.",
  },
  {
    q: "How does Pan-India white-glove audio delivery work?",
    a: "Heavy and sensitive audiophile equipment (such as floor-standing towers and vacuum tube amplifiers) are packaged in reinforced, tamper-evident shock-absorbing crates. We ship via express air and express surface logistics with transit insurance included at no additional charge.",
  },
  {
    q: "Can I audition speakers before purchasing?",
    a: "Yes! Our flagship acoustic listening studio in Bandra West, Mumbai offers acoustically treated listening rooms where you can test amplifiers, turntables, and speakers with your own reference vinyl or digital playlists. Private auditions can be scheduled via our Contact page.",
  },
  {
    q: "What payment methods do you accept?",
    a: "We accept all major Indian credit and debit cards, UPI (Google Pay, PhonePe, Paytm, BHIM), NetBanking across 50+ Indian banks, and Cash on Delivery for select serviceable locations.",
  },
  {
    q: "Do you offer technical assistance for turntable setup?",
    a: "Yes. Our concierge technical team provides remote and on-site guidance for tonearm balancing, tracking force calibration, cartridge alignment, and phono stage pairing.",
  },
];

export default function FaqsPage() {
  return (
    <ContentPageShell
      title="Frequently Asked Questions"
      subtitle="Everything you need to know about purchasing, shipping, and caring for your audio equipment."
    >
      <div className="space-y-6 not-prose">
        {FAQS.map((faq, idx) => (
          <div key={idx} className="p-5 bg-[#F3F4F6] rounded-2xl">
            <h2 className="text-sm sm:text-base font-medium text-[#111111] mb-2">
              {faq.q}
            </h2>
            <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
              {faq.a}
            </p>
          </div>
        ))}
      </div>
    </ContentPageShell>
  );
}
