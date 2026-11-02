import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils/cn";

interface LogoProps {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  href?: string;
}

export function Logo({ className, size = "md", href = "/" }: LogoProps) {
  // Dimensions and text styling
  const sizeMap = {
    sm: "h-5 text-sm tracking-[0.25em]",
    md: "h-6 text-lg tracking-[0.25em]",
    lg: "h-8 text-2xl tracking-[0.28em]",
    xl: "h-10 text-3xl tracking-[0.3em]",
  };

  const content = (
    <div
      className={cn(
        "inline-flex items-center font-serif uppercase font-light text-gold select-none transition-opacity hover:opacity-90",
        sizeMap[size],
        className
      )}
      style={{
        fontFamily: "'Playfair Display', Georgia, 'Times New Roman', serif",
        letterSpacing: "0.26em",
      }}
      aria-label="VIOLA - Premium Audio"
    >
      <svg
        viewBox="0 0 160 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-auto"
      >
        <text
          x="50%"
          y="65%"
          dominantBaseline="middle"
          textAnchor="middle"
          fill="#C9A227"
          fontFamily="'Playfair Display', Georgia, 'Times New Roman', serif"
          fontSize="24"
          fontWeight="400"
          letterSpacing="7"
        >
          VIOLA
        </text>
      </svg>
    </div>
  );

  if (href) {
    return <Link href={href}>{content}</Link>;
  }

  return content;
}
