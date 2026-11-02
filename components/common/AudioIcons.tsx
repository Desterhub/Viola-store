import React from "react";

interface IconProps extends React.SVGProps<SVGSVGElement> {
  className?: string;
  size?: number;
}

export function AmplifierIcon({ className = "w-14 h-14", size = 56, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      {/* Amplifier chassis */}
      <rect x="8" y="20" width="48" height="26" rx="4" />
      {/* Front panel elements */}
      <circle cx="20" cy="33" r="5" />
      <circle cx="20" cy="33" r="1.5" />
      <rect x="30" y="29" width="12" height="7" rx="1.5" />
      <circle cx="48" cy="33" r="2.5" />
      {/* Feet */}
      <line x1="16" y1="46" x2="16" y2="50" />
      <line x1="48" y1="46" x2="48" y2="50" />
    </svg>
  );
}

export function TurntableIcon({ className = "w-14 h-14", size = 56, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      {/* Turntable plinth */}
      <rect x="8" y="16" width="48" height="34" rx="4" />
      {/* Platter */}
      <circle cx="27" cy="33" r="12" />
      <circle cx="27" cy="33" r="3" />
      {/* Tonearm */}
      <circle cx="47" cy="23" r="2.5" />
      <path d="M47 25.5 L46 41 L40 43" />
      <rect x="37" y="42" width="4" height="3" rx="0.5" transform="rotate(-20 37 42)" />
    </svg>
  );
}

export function SpeakerIcon({ className = "w-14 h-14", size = 56, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      {/* Upright speaker cabinet */}
      <rect x="19" y="10" width="26" height="44" rx="4" />
      {/* Tweeter */}
      <circle cx="32" cy="22" r="4" />
      <circle cx="32" cy="22" r="1.5" />
      {/* Woofer */}
      <circle cx="32" cy="38" r="7" />
      <circle cx="32" cy="38" r="3" />
    </svg>
  );
}

export function WooferIcon({ className = "w-14 h-14", size = 56, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      {/* Outer frame */}
      <circle cx="32" cy="32" r="22" />
      {/* Concentric woofer rings */}
      <circle cx="32" cy="32" r="15" />
      <circle cx="32" cy="32" r="9" />
      <circle cx="32" cy="32" r="4" />
    </svg>
  );
}

export function SubwooferIcon({ className = "w-14 h-14", size = 56, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      {/* Subwoofer cube enclosure */}
      <rect x="14" y="14" width="36" height="36" rx="4" />
      {/* Large centered woofer driver */}
      <circle cx="32" cy="32" r="12" />
      <circle cx="32" cy="32" r="5" />
      {/* Feet */}
      <line x1="20" y1="50" x2="20" y2="53" />
      <line x1="44" y1="50" x2="44" y2="53" />
    </svg>
  );
}

export function getAudioCategoryIcon(iconKey: string, className = "w-14 h-14") {
  switch (iconKey?.toLowerCase()) {
    case "amplifier":
    case "amplifiers":
      return <AmplifierIcon className={className} />;
    case "turntable":
    case "turntables":
      return <TurntableIcon className={className} />;
    case "speaker":
    case "speakers":
      return <SpeakerIcon className={className} />;
    case "woofer":
    case "woofers":
      return <WooferIcon className={className} />;
    case "subwoofer":
    case "subwoofers":
      return <SubwooferIcon className={className} />;
    default:
      return <SpeakerIcon className={className} />;
  }
}
