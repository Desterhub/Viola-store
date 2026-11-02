import React from "react";
import Link from "next/link";

interface Props {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function ContentPageShell({ title, subtitle, children }: Props) {
  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[#6B7280] mb-6">
        <Link href="/" className="hover:text-[#111111] transition-colors">
          Home
        </Link>
        <span>/</span>
        <span className="text-[#111111] font-medium">{title}</span>
      </nav>

      {/* Header */}
      <div className="border-b border-[#E5E7EB] pb-6 mb-8">
        <h1 className="text-3xl sm:text-4xl font-normal text-[#111111] tracking-tight mb-2">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm sm:text-base text-[#6B7280] font-light leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {/* Body */}
      <div className="prose prose-neutral max-w-none text-xs sm:text-sm text-[#374151] leading-relaxed space-y-6">
        {children}
      </div>
    </div>
  );
}
