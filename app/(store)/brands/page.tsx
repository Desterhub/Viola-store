import React from "react";
import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Authorised Audio Brands | VIOLA",
  description: "Explore our portfolio of world-renowned audiophile brands.",
};

const BRANDS = [
  { name: "Bowers & Wilkins", slug: "bowers-wilkins", country: "United Kingdom", desc: "Legendary British loudspeaker engineering and acoustic research." },
  { name: "KEF", slug: "kef", country: "United Kingdom", desc: "Pioneers of Uni-Q and Metamaterial Absorption Technology." },
  { name: "Marantz", slug: "marantz", country: "Japan / USA", desc: "Because music matters. Discrete HDAM circuitry and warm, spacious sound." },
  { name: "Pro-Ject", slug: "pro-ject", country: "Austria", desc: "Handmade European turntables and precision analog playback systems." },
  { name: "Klipsch", slug: "klipsch", country: "United States", desc: "Dynamic horn-loaded loudspeakers delivering high efficiency and raw power." },
  { name: "SVS", slug: "svs", country: "United States", desc: "World-class subwoofers and precision reference home theater acoustics." },
  { name: "DALI", slug: "dali", country: "Denmark", desc: "Danish Audiophile Loudspeaker Industries. Natural, distortion-free sound." },
  { name: "Monitor Audio", slug: "monitor-audio", country: "United Kingdom", desc: "C-CAM metal dome transducers and British architectural speaker design." },
  { name: "Sonos", slug: "sonos", country: "United States", desc: "Seamless wireless spatial audio and multi-room listening ecosystems." },
  { name: "Denon", slug: "denon", country: "Japan", desc: "Over a century of Japanese audio excellence, AV receivers, and Hi-Fi." },
  { name: "Yamaha", slug: "yamaha", country: "Japan", desc: "Natural Sound philosophy rooted in a profound legacy of musical instruments." },
  { name: "Audio-Technica", slug: "audio-technica", country: "Japan", desc: "World-renowned analog cartridges, turntables, and studio monitoring." },
];

export default function BrandsPage() {
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="text-center max-w-xl mx-auto mb-12">
        <h1 className="text-3xl sm:text-4xl font-normal text-[#111111] mb-2">
          Our Curated Brands
        </h1>
        <p className="text-xs sm:text-sm text-[#6B7280]">
          We partner exclusively with authorized global distributors to guarantee genuine Indian warranties, white-glove setup, and certified performance.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {BRANDS.map((brand) => (
          <Link
            key={brand.slug}
            href={`/shop?brand=${encodeURIComponent(brand.name)}`}
            className="group bg-[#F3F4F6] rounded-2xl p-6 hover:bg-[#EBECEF] transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-medium text-[#111111] group-hover:text-gold transition-colors">
                  {brand.name}
                </h2>
                <span className="text-[11px] text-[#9CA3AF] uppercase tracking-wider">
                  {brand.country}
                </span>
              </div>
              <p className="text-xs text-[#4B5563] leading-relaxed">
                {brand.desc}
              </p>
            </div>
            <div className="pt-4 text-xs font-semibold text-[#111111] flex items-center gap-1 group-hover:translate-x-1 transition-transform">
              <span>Explore Products</span>
              <span>→</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
