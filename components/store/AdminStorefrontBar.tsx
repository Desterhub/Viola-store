"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  LayoutDashboard,
  Package,
  ShoppingBag,
  Sliders,
  Settings,
  Plus,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export function AdminStorefrontBar() {
  const { isAdmin, displayName, mounted = true } = useAuth() as any;
  const [collapsed, setCollapsed] = useState(false);

  if (!isAdmin) return null;

  return (
    <aside aria-label="Administrator Controls" className="w-full bg-[#181614] text-white border-b border-[#2A2724] relative z-50 text-xs">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 sm:gap-4">
        {/* Left: Admin Identifier */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#C9A227]/20 border border-[#C9A227]/40 rounded-full text-[#E5C158] font-medium text-[11px] tracking-wide">
            <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>VIOLA ADMIN</span>
          </div>
          <span className="hidden md:inline text-[#A39E93] text-[11px]">
            Welcome, <strong className="text-white font-medium">{displayName}</strong>
          </span>
        </div>

        {/* Right: Quick Admin Controls */}
        <div className="flex items-center flex-wrap gap-1.5 sm:gap-2">
          <Link
            href="/admin/dashboard"
            className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white text-[11px] font-medium transition-colors"
          >
            <LayoutDashboard className="w-3 h-3 text-[#C9A227]" strokeWidth={1.5} />
            <span>Dashboard</span>
          </Link>

          <Link
            href="/admin/products"
            className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white text-[11px] font-medium transition-colors"
          >
            <Package className="w-3 h-3 text-[#C9A227]" strokeWidth={1.5} />
            <span>Products</span>
          </Link>

          <Link
            href="/admin/orders"
            className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white text-[11px] font-medium transition-colors"
          >
            <ShoppingBag className="w-3 h-3 text-[#C9A227]" strokeWidth={1.5} />
            <span>Orders</span>
          </Link>

          <Link
            href="/admin/inventory"
            className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white text-[11px] font-medium transition-colors"
          >
            <Sliders className="w-3 h-3 text-[#C9A227]" strokeWidth={1.5} />
            <span>Inventory</span>
          </Link>

          <Link
            href="/admin/settings"
            className="hidden md:flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white text-[11px] font-medium transition-colors"
          >
            <Settings className="w-3 h-3 text-[#C9A227]" strokeWidth={1.5} />
            <span>Settings</span>
          </Link>

          <Link
            href="/admin/products/new"
            className="flex items-center gap-1 px-3 py-1 rounded-full bg-[#C9A227] hover:bg-[#B38F1E] text-black font-semibold text-[11px] transition-colors"
          >
            <Plus className="w-3 h-3" strokeWidth={2} />
            <span>Add Product</span>
          </Link>
        </div>
      </div>
    </aside>
  );
}
