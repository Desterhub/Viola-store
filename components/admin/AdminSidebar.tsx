"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Layers,
  ShoppingBag,
  Users,
  Archive,
  Image as ImageIcon,
  Settings,
} from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { cn } from "@/lib/utils/cn";

// Exact navigation items in the exact order requested in Section 4 of AGENTS.md
const ADMIN_NAV_ITEMS = [
  { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { name: "Products", href: "/admin/products", icon: Package },
  { name: "Categories", href: "/admin/categories", icon: Layers },
  { name: "Orders", href: "/admin/orders", icon: ShoppingBag },
  { name: "Customers", href: "/admin/customers", icon: Users },
  { name: "Inventory", href: "/admin/inventory", icon: Archive },
  { name: "Homepage Banners", href: "/admin/banners", icon: ImageIcon },
  { name: "Settings", href: "/admin/settings", icon: Settings },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-white border-r border-[#E5E7EB] min-h-screen flex flex-col justify-between p-6 shrink-0">
      <div>
        {/* Brand Logo */}
        <div className="pb-8 pt-2 px-2 border-b border-[#E5E7EB]">
          <Logo size="lg" href="/admin/dashboard" />
          <span className="block text-[10px] text-[#9CA3AF] tracking-widest uppercase mt-1">
            Admin Workspace
          </span>
        </div>

        {/* Navigation list */}
        <nav className="mt-6 space-y-1">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/admin/dashboard" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-normal transition-all duration-150",
                  isActive
                    ? "bg-[#F3F4F6] text-[#111111] font-medium"
                    : "text-[#6B7280] hover:text-[#111111] hover:bg-[#F9FAFB]"
                )}
              >
                <Icon
                  className={cn("w-4 h-4 shrink-0", isActive ? "text-[#111111]" : "text-[#6B7280]")}
                  strokeWidth={1.35}
                />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom link to public store */}
      <div className="pt-6 border-t border-[#E5E7EB]">
        <Link
          href="/"
          target="_blank"
          className="flex items-center justify-between text-xs text-[#6B7280] hover:text-[#111111] py-2 px-3 rounded-xl hover:bg-[#F3F4F6] transition-colors"
        >
          <span>View Public Store</span>
          <span className="text-[10px]">↗</span>
        </Link>
      </div>
    </aside>
  );
}
