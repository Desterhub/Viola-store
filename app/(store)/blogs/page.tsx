import React from "react";
import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Audio Insights & Guides | VIOLA Blog",
  description: "Acoustic guides, equipment deep-dives, and audiophile wisdom from the VIOLA engineering team.",
};

const ARTICLES = [
  {
    title: "The Beginner's Guide to Audiophile Turntable Calibration",
    slug: "turntable-calibration-guide",
    date: "28 Oct 2024",
    readTime: "6 min read",
    category: "Turntables",
    excerpt: "Learn how precise tracking force, anti-skate calibration, and cartridge alignment unlock rich analog warmth without groove wear.",
  },
  {
    title: "Bookshelf vs Floor-Standing Speakers: Room Acoustic Guidelines",
    slug: "bookshelf-vs-floorstanding-speakers",
    date: "14 Oct 2024",
    readTime: "8 min read",
    category: "Acoustics",
    excerpt: "Why room volume, boundary reinforcement, and listening distance determine whether stand-mounts or multi-driver towers will sound best.",
  },
  {
    title: "Demystifying Integrated Amplifiers: Power, Current & Headroom",
    slug: "amplifier-power-and-headroom",
    date: "02 Oct 2024",
    readTime: "5 min read",
    category: "Amplification",
    excerpt: "Why raw wattage numbers can be misleading, and how high instantaneous current delivery defines dynamic ease in modern Hi-Fi.",
  },
];

export default function BlogsPage() {
  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="text-center max-w-xl mx-auto mb-12">
        <h1 className="text-3xl sm:text-4xl font-normal text-[#111111] mb-2">
          VIOLA Audio Insights
        </h1>
        <p className="text-xs sm:text-sm text-[#6B7280]">
          Curated listening guides, acoustic engineering articles, and equipment pairing advice from our studio specialists.
        </p>
      </div>

      <div className="space-y-6">
        {ARTICLES.map((article) => (
          <article
            key={article.slug}
            className="bg-[#F3F4F6] rounded-2xl p-6 sm:p-8 hover:bg-[#EBECEF] transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-3 text-xs text-[#6B7280] mb-2">
                <span className="font-semibold text-gold uppercase tracking-wider text-[11px]">
                  {article.category}
                </span>
                <span>•</span>
                <span>{article.date}</span>
                <span>•</span>
                <span>{article.readTime}</span>
              </div>

              <h2 className="text-xl sm:text-2xl font-medium text-[#111111] mb-2.5">
                {article.title}
              </h2>

              <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed mb-4">
                {article.excerpt}
              </p>
            </div>

            <div className="text-xs font-semibold text-[#111111] flex items-center gap-1">
              <span>Read Full Article</span>
              <span>→</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
