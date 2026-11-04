"use client";

import React from "react";

export function BrandLogo({
  brand,
  className = "h-6 w-auto text-current",
  invert = false,
}: {
  brand: string;
  className?: string;
  invert?: boolean;
}) {
  const b = brand.toLowerCase();
  const fill = invert ? "#FFFFFF" : "#111111";

  if (b.includes("bowers") || b.includes("b&w")) {
    return (
      <svg viewBox="0 0 280 40" className={className} fill="currentColor">
        <text
          x="0"
          y="28"
          fontFamily="'Times New Roman', Times, serif"
          fontSize="24"
          fontWeight="500"
          letterSpacing="0.05em"
          fill="currentColor"
        >
          Bowers &amp; Wilkins
        </text>
      </svg>
    );
  }

  if (b.includes("kef")) {
    return (
      <svg viewBox="0 0 120 40" className={className} fill="currentColor">
        <text
          x="0"
          y="30"
          fontFamily="'Arial Black', Impact, sans-serif"
          fontSize="32"
          fontWeight="900"
          letterSpacing="0.12em"
          fill="currentColor"
        >
          KEF
        </text>
      </svg>
    );
  }

  if (b.includes("marantz")) {
    return (
      <svg viewBox="0 0 200 40" className={className} fill="currentColor">
        <text
          x="0"
          y="28"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontSize="26"
          fontWeight="700"
          letterSpacing="0.04em"
          fill="currentColor"
        >
          marantz
        </text>
      </svg>
    );
  }

  if (b.includes("klipsch")) {
    return (
      <svg viewBox="0 0 180 40" className={className} fill="currentColor">
        <text
          x="0"
          y="30"
          fontFamily="'Helvetica Neue', Arial, sans-serif"
          fontSize="28"
          fontWeight="900"
          letterSpacing="-0.02em"
          fontStyle="italic"
          fill="currentColor"
        >
          Klipsch
        </text>
      </svg>
    );
  }

  if (b.includes("project") || b.includes("pro-ject")) {
    return (
      <svg viewBox="0 0 220 40" className={className} fill="currentColor">
        <text
          x="0"
          y="24"
          fontFamily="'Century Gothic', sans-serif"
          fontSize="22"
          fontWeight="700"
          letterSpacing="0.08em"
          fill="currentColor"
        >
          Pro-Ject
        </text>
        <text
          x="0"
          y="36"
          fontFamily="sans-serif"
          fontSize="8"
          fontWeight="600"
          letterSpacing="0.32em"
          fill="#A89E90"
        >
          AUDIO SYSTEMS
        </text>
      </svg>
    );
  }

  if (b.includes("svs")) {
    return (
      <svg viewBox="0 0 120 40" className={className} fill="currentColor">
        <rect x="0" y="4" width="90" height="32" rx="4" fill="currentColor" />
        <text
          x="45"
          y="27"
          fontFamily="'Arial Black', sans-serif"
          fontSize="20"
          fontWeight="900"
          letterSpacing="0.08em"
          fill="#181614"
          textAnchor="middle"
        >
          SVS
        </text>
      </svg>
    );
  }

  if (b.includes("dali")) {
    return (
      <svg viewBox="0 0 140 40" className={className} fill="currentColor">
        <rect x="0" y="4" width="32" height="32" rx="2" fill="#C5221F" />
        <text
          x="16"
          y="26"
          fontFamily="'Arial Black', sans-serif"
          fontSize="14"
          fontWeight="900"
          fill="#FFFFFF"
          textAnchor="middle"
        >
          D
        </text>
        <text
          x="42"
          y="28"
          fontFamily="'Arial Black', sans-serif"
          fontSize="22"
          fontWeight="900"
          letterSpacing="0.1em"
          fill="currentColor"
        >
          DALI
        </text>
      </svg>
    );
  }

  if (b.includes("audio-technica") || b.includes("technica")) {
    return (
      <svg viewBox="0 0 260 40" className={className} fill="currentColor">
        <circle cx="18" cy="20" r="14" stroke="currentColor" strokeWidth="2.5" fill="none" />
        <circle cx="18" cy="20" r="7" stroke="currentColor" strokeWidth="2" fill="none" />
        <polygon points="18,10 24,24 12,24" fill="currentColor" />
        <text
          x="42"
          y="26"
          fontFamily="'Helvetica Neue', Arial, sans-serif"
          fontSize="18"
          fontWeight="700"
          letterSpacing="0.04em"
          fill="currentColor"
        >
          audio-technica
        </text>
      </svg>
    );
  }

  if (b.includes("monitor")) {
    return (
      <svg viewBox="0 0 240 40" className={className} fill="currentColor">
        <text
          x="0"
          y="26"
          fontFamily="'Century Gothic', sans-serif"
          fontSize="19"
          fontWeight="800"
          letterSpacing="0.14em"
          fill="currentColor"
        >
          MONITOR AUDIO
        </text>
      </svg>
    );
  }

  if (b.includes("sonos")) {
    return (
      <svg viewBox="0 0 160 40" className={className} fill="currentColor">
        <text
          x="0"
          y="29"
          fontFamily="'Arial Black', sans-serif"
          fontSize="26"
          fontWeight="900"
          letterSpacing="0.18em"
          fill="currentColor"
        >
          SONOS
        </text>
      </svg>
    );
  }

  if (b.includes("denon")) {
    return (
      <svg viewBox="0 0 160 40" className={className} fill="currentColor">
        <text
          x="0"
          y="28"
          fontFamily="'Helvetica Neue', Arial, sans-serif"
          fontSize="24"
          fontWeight="800"
          letterSpacing="0.14em"
          fill="currentColor"
        >
          DENON
        </text>
      </svg>
    );
  }

  if (b.includes("yamaha")) {
    return (
      <svg viewBox="0 0 200 40" className={className} fill="currentColor">
        <circle cx="16" cy="20" r="12" stroke="currentColor" strokeWidth="2" fill="none" />
        <path d="M16 8 L16 32 M8 14 L24 26 M8 26 L24 14" stroke="currentColor" strokeWidth="2" />
        <text
          x="38"
          y="27"
          fontFamily="'Arial Black', sans-serif"
          fontSize="22"
          fontWeight="900"
          letterSpacing="0.12em"
          fill="currentColor"
        >
          YAMAHA
        </text>
      </svg>
    );
  }

  return (
    <span className="font-bold text-base tracking-wider uppercase">{brand}</span>
  );
}
