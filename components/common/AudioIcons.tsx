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

export function ProjectorIcon({ className = "w-14 h-14", size = 56, ...props }: IconProps) {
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
      {/* Projector body */}
      <rect x="8" y="21" width="48" height="22" rx="4" />
      {/* Offset cinema lens */}
      <circle cx="42" cy="32" r="7" />
      <circle cx="42" cy="32" r="3" />
      {/* Cooling vents */}
      <line x1="15" y1="28" x2="27" y2="28" />
      <line x1="15" y1="32" x2="27" y2="32" />
      <line x1="15" y1="36" x2="24" y2="36" />
      {/* Feet */}
      <line x1="16" y1="43" x2="16" y2="47" />
      <line x1="48" y1="43" x2="48" y2="47" />
    </svg>
  );
}

export function StreamerIcon({ className = "w-14 h-14", size = 56, ...props }: IconProps) {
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
      {/* Compact hi-fi network chassis */}
      <rect x="10" y="26" width="44" height="20" rx="4" />
      {/* OLED display & knob */}
      <rect x="17" y="32" width="18" height="8" rx="1.5" />
      <circle cx="44" cy="36" r="3.5" />
      {/* Wireless signal arcs above */}
      <path d="M26 21a8 8 0 0 1 12 0" />
      <path d="M22 17a14 14 0 0 1 20 0" />
    </svg>
  );
}

export function AvReceiverIcon({ className = "w-14 h-14", size = 56, ...props }: IconProps) {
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
      {/* Tall AVR chassis */}
      <rect x="8" y="17" width="48" height="30" rx="4" />
      {/* Symmetric selector and master volume dials */}
      <circle cx="17" cy="32" r="4.5" />
      <circle cx="47" cy="32" r="4.5" />
      {/* Center OLED screen & buttons */}
      <rect x="25" y="25" width="14" height="9" rx="1.5" />
      <line x1="25" y1="39" x2="39" y2="39" />
      {/* Feet */}
      <line x1="15" y1="47" x2="15" y2="51" />
      <line x1="49" y1="47" x2="49" y2="51" />
    </svg>
  );
}

export function HomeAutomationIcon({ className = "w-14 h-14", size = 56, ...props }: IconProps) {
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
      {/* Architectural roof */}
      <path d="M12 28 L32 13 L52 28" />
      <path d="M17 24.5 V48 H47 V24.5" />
      {/* Smart touch keypad inside home */}
      <rect x="24" y="30" width="16" height="12" rx="2" />
      <circle cx="29" cy="34.5" r="1" />
      <circle cx="35" cy="34.5" r="1" />
      <line x1="28" y1="38.5" x2="36" y2="38.5" />
    </svg>
  );
}

export function CableIcon({ className = "w-14 h-14", size = 56, ...props }: IconProps) {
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
      {/* Coiled braided cable */}
      <circle cx="32" cy="32" r="15" />
      <circle cx="32" cy="32" r="10" />
      {/* RCA / Banana plug tips */}
      <path d="M45 39 L53 46" />
      <rect x="51" y="44" width="6" height="5" rx="1" transform="rotate(42 51 44)" />
      <path d="M19 25 L11 18" />
      <rect x="7" y="14" width="6" height="5" rx="1" transform="rotate(42 7 14)" />
    </svg>
  );
}

export function getAudioCategoryIcon(iconKey: string, className = "w-14 h-14") {
  switch (iconKey?.toLowerCase()) {
    case "projector":
    case "projectors":
      return <ProjectorIcon className={className} />;
    case "amplifier":
    case "amplifiers":
      return <AmplifierIcon className={className} />;
    case "turntable":
    case "turntables":
      return <TurntableIcon className={className} />;
    case "streamer":
    case "streamers":
      return <StreamerIcon className={className} />;
    case "av-receiver":
    case "av-receivers":
      return <AvReceiverIcon className={className} />;
    case "speaker":
    case "speakers":
      return <SpeakerIcon className={className} />;
    case "woofer":
    case "woofers":
      return <WooferIcon className={className} />;
    case "subwoofer":
    case "subwoofers":
      return <SubwooferIcon className={className} />;
    case "home-automation":
      return <HomeAutomationIcon className={className} />;
    case "cable":
    case "cables":
      return <CableIcon className={className} />;
    default:
      return <SpeakerIcon className={className} />;
  }
}
