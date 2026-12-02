import React from "react";
import Link from "next/link";

export function UtilityBar() {
  return (
    <div className="w-full bg-[#F8F6F2]/88 backdrop-blur-sm border-b border-[#EBE5DB] h-8 flex items-center justify-center">
      <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 flex items-center justify-center gap-3 text-xs text-[#736E67]">
        <Link
          href="/shop?offers=true"
          className="hover:text-[#181614] transition-colors font-normal tracking-wide"
        >
          Offers
        </Link>
        <span className="text-[#D8D2C5] select-none text-[10px]">|</span>
        <Link
          href="/contact"
          className="hover:text-[#181614] transition-colors font-normal tracking-wide"
        >
          Support
        </Link>
      </div>
    </div>
  );
}
