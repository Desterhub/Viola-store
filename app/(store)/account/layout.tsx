"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { User, Package, Heart, MapPin, LogOut, LayoutDashboard } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

const ACCOUNT_NAV = [
  { name: "Dashboard", href: "/account/dashboard", icon: LayoutDashboard },
  { name: "My Profile", href: "/account/profile", icon: User },
  { name: "My Orders", href: "/account/orders", icon: Package },
  { name: "Wishlist", href: "/account/wishlist", icon: Heart },
  { name: "Addresses", href: "/account/addresses", icon: MapPin },
];

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
      const supabase = createClient();
      await supabase.auth.signOut().catch(() => {});
    } catch {
      // Ignore
    }
    toast.success("Signed out successfully");
    window.location.assign("/");
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Mobile Horizontal Tab Navigation (replaces the clumsy box on mobile) */}
        <div className="w-full lg:hidden flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mt-2 mb-2">
          {ACCOUNT_NAV.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href === "/account/orders" && pathname === "/account");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium shrink-0 transition-all ${
                  isActive
                    ? "bg-[#181614] text-white shadow-sm"
                    : "bg-[#F3EFE7] text-[#736E67] hover:text-[#181614] hover:bg-[#EBE5DB]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </div>

        {/* Desktop Left Navigation Sidebar matching Image 3 */}
        <aside className="hidden lg:block w-60 shrink-0 bg-white border border-[#E5E7EB] rounded-2xl p-3 space-y-1">
          {ACCOUNT_NAV.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href === "/account/orders" && pathname === "/account");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[#F3F4F6] text-[#111111]"
                    : "text-[#6B7280] hover:text-[#111111] hover:bg-[#F9FAFB]"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.25} />
                <span>{item.name}</span>
              </Link>
            );
          })}

          <div className="pt-2 border-t border-[#E5E7EB] mt-2">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium text-[#6B7280] hover:text-red-600 hover:bg-red-50 transition-colors text-left"
            >
              <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.25} />
              <span>Logout</span>
            </button>
          </div>
        </aside>

        {/* Right Content Area */}
        <main className="flex-1 w-full min-w-0">{children}</main>
      </div>
    </div>
  );
}
