import React from "react";
import Link from "next/link";

export function UtilityBar() {
  return (
    <div className="w-full bg-[#F3F4F6] border-b border-[#E5E7EB] h-8 flex items-center justify-center">
      <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 flex items-center justify-center gap-3 text-xs text-[#6B7280]">
        <Link
          href="/shop?offers=true"
          className="hover:text-[#111111] transition-colors font-normal tracking-wide"
        >
          Offers
        </Link>
        <span className="text-[#D1D5DB] select-none text-[10px]">|</span>
        <Link
          href="/contact"
          className="hover:text-[#111111] transition-colors font-normal tracking-wide"
        >
          Support
        </Link>
      </div>
    </div>
  );
}
