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
  X,
  ChevronLeft,
  ChevronRight,
  Store,
} from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { cn } from "@/lib/utils/cn";
import { useAdmin } from "./AdminContext";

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
  const {
    sidebarOpen,
    setSidebarOpen,
    desktopCollapsed,
    toggleDesktopCollapsed,
  } = useAdmin();

  return (
    <>
      {/* Mobile Drawer Backdrop Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-40 lg:hidden transition-opacity duration-300"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Slideable & Responsive Sidebar */}
      <aside
        className={cn(
          // Mobile: slide-out off-canvas drawer
          "fixed inset-y-0 left-0 z-50 bg-white border-r border-[#E5E7EB] flex flex-col justify-between transition-all duration-300 ease-in-out overflow-y-auto",
          sidebarOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full",
          // Desktop: in-flow static sidebar
          "lg:static lg:translate-x-0 lg:z-30 lg:shadow-none min-h-screen shrink-0",
          desktopCollapsed ? "w-72 lg:w-20 p-4" : "w-72 lg:w-64 p-6"
        )}
      >
        <div>
          {/* Brand Logo & Close / Collapse Toggle */}
          <div className="pb-6 pt-1 px-1 border-b border-[#E5E7EB] flex items-center justify-between">
            <div className={cn("overflow-hidden transition-all", desktopCollapsed && "lg:hidden")}>
              <Logo size="md" href="/admin/dashboard" />
              <span className="block text-[10px] text-[#9CA3AF] tracking-widest uppercase mt-1">
                Admin Workspace
              </span>
            </div>

            {/* Desktop Collapsed Mini Logo */}
            {desktopCollapsed && (
              <div className="hidden lg:flex w-full justify-center">
                <Link
                  href="/admin/dashboard"
                  className="font-serif text-lg font-bold text-[#C9A227] tracking-wider"
                >
                  V
                </Link>
              </div>
            )}

            {/* Close Button on Mobile */}
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 text-[#6B7280] hover:text-[#111111] hover:bg-[#F3F4F6] rounded-xl lg:hidden transition-colors"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" strokeWidth={1.5} />
            </button>

            {/* Desktop Collapse Toggle */}
            <button
              onClick={toggleDesktopCollapsed}
              className="hidden lg:flex p-1.5 text-[#9CA3AF] hover:text-[#111111] hover:bg-[#F3F4F6] rounded-xl transition-colors"
              title={desktopCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label="Toggle sidebar collapse"
            >
              {desktopCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Navigation Items */}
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
                  onClick={() => setSidebarOpen(false)}
                  title={item.name}
                  className={cn(
                    "flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-normal transition-all duration-150",
                    desktopCollapsed && "lg:justify-center lg:px-2",
                    isActive
                      ? "bg-[#F3F4F6] text-[#111111] font-medium"
                      : "text-[#6B7280] hover:text-[#111111] hover:bg-[#F9FAFB]"
                  )}
                >
                  <Icon
                    className={cn(
                      "w-4 h-4 shrink-0",
                      isActive ? "text-[#111111]" : "text-[#6B7280]"
                    )}
                    strokeWidth={1.35}
                  />
                  <span className={cn(desktopCollapsed && "lg:hidden")}>
                    {item.name}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Actions: View Storefront */}
        <div className="pt-6 border-t border-[#E5E7EB] space-y-2">
          <Link
            href="/"
            className={cn(
              "flex items-center justify-between text-xs text-[#6B7280] hover:text-[#111111] py-2 px-3 rounded-xl hover:bg-[#F3F4F6] transition-colors",
              desktopCollapsed && "lg:justify-center lg:px-2"
            )}
            title="Return to Public Storefront"
          >
            <div className="flex items-center gap-2">
              <Store className="w-4 h-4 shrink-0 text-[#C9A227]" strokeWidth={1.5} />
              <span className={cn(desktopCollapsed && "lg:hidden")}>
                Return to Store
              </span>
            </div>
            <span className={cn("text-[10px]", desktopCollapsed && "lg:hidden")}>↗</span>
          </Link>
        </div>
      </aside>
    </>
  );
}
