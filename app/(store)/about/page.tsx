import React from "react";
import { Metadata } from "next";
import { ContentPageShell } from "@/components/store/ContentPageShell";

export const metadata: Metadata = {
  title: "Our Story | VIOLA Premium Audio",
  description: "Crafting meaningful everyday listening experiences through world-class audio curation.",
};

export default function AboutPage() {
  return (
    <ContentPageShell
      title="Our Story"
      subtitle="VIOLA was born from an uncompromising reverence for authentic acoustic reproduction."
    >
      <p>
        In an era of mass-produced, overly compressed sound, we believe that listening to music should be an intentional, emotionally moving ritual. Founded in Mumbai, VIOLA curates the world’s most distinguished high-fidelity audio brands—bringing authentic concert-hall clarity, analog warmth, and cinematic authority directly into Indian living spaces.
      </p>

      <h2 className="text-lg font-medium text-[#111111] pt-2">Curated for Discerning Ears</h2>
      <p>
        Every amplifier, turntable, speaker, and subwoofer in our catalog undergoes rigorous evaluation by our acoustic engineers. We look beyond raw specifications to the soul of the component: timber neutrality, transient speed, spatial imaging, and mechanical build longevity.
      </p>

      <h2 className="text-lg font-medium text-[#111111] pt-2">Authorized Pan-India Care</h2>
      <p>
        As certified direct retail partners for global manufacturers like Bowers & Wilkins, KEF, Marantz, and Audio-Technica, every product purchased through VIOLA is 100% genuine, tax-invoiced with GST, and protected by comprehensive authorized Indian brand warranties.
      </p>

      <div className="p-6 bg-[#F3F4F6] rounded-2xl not-prose my-6">
        <h3 className="text-sm font-semibold text-[#111111] mb-1">Our Listening Studio</h3>
        <p className="text-xs text-[#4B5563] leading-relaxed">
          VIOLA Audio Flagship Studio, Bandra West, Mumbai, Maharashtra 400050.<br />
          Open Monday to Saturday: 11:00 AM – 8:40 PM • Sunday: 11:00 AM – 6:00 PM.<br />
          Email: <a href="mailto:redefineaudio@gmail.com" className="underline">redefineaudio@gmail.com</a> • WhatsApp / Phone:{" "}
          <a
            href="https://wa.me/918424034536?text=Hello%20VIOLA%20Audio%2C%20I%20would%20like%20assistance%20regarding%20your%20audio%20systems."
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#15803D] font-medium underline"
          >
            +91 84240 34536 (Chat on WhatsApp)
          </a>
        </p>
      </div>
    </ContentPageShell>
  );
}
