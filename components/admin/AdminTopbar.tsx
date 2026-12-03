"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Bell, ChevronDown, LogOut, Menu, Store } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { useAdmin } from "./AdminContext";
import { useAdminStore } from "@/hooks/useAdminStore";

export function AdminTopbar() {
  const router = useRouter();
  const { toggleSidebar } = useAdmin();
  const storeOrders = useAdminStore((s) => s.orders);
  const dbConnected = useAdminStore((s) => s.dbConnected);
  const dbStatus = useAdminStore((s) => s.dbStatus);
  const syncFromServer = useAdminStore((s) => s.syncFromServer);
  const [searchQuery, setSearchQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const recentAlerts = storeOrders.slice(0, 5);
  const [adminUser, setAdminUser] = useState({ name: "Harsh", email: "harsh@violaaudio.in" });
  const supabase = createClient();

  useEffect(() => {
    syncFromServer();
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") syncFromServer(false);
    }, 15000);
    return () => clearInterval(interval);
  }, [syncFromServer]);

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    router.push(`/admin/orders?q=${encodeURIComponent(q)}`);
  };

  useEffect(() => {
    async function loadAdminInfo() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session?.user) {
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (user) {
            const { data: profile } = await supabase
              .from("profiles")
              .select("full_name")
              .eq("id", user.id)
              .maybeSingle();

            setAdminUser({
              name: profile?.full_name || "Administrator",
              email: user.email || "",
            });
            return;
          }
        }
      } catch {
        // Fallback to signed admin session
      }

      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (data?.authenticated && data?.user) {
            setAdminUser({
              name: data.profile?.full_name || "Harsh",
              email: data.user.email || "harsh@violaaudio.in",
            });
          }
        }
      } catch {
        // Ignore
      }
    }
    loadAdminInfo();
  }, [supabase]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => { });
    await supabase.auth.signOut().catch(() => { });
    toast.success("Logged out successfully");
    window.location.assign("/login");
  };

  return (
    <header className="h-16 bg-white border-b border-[#EBE5DB] px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sticky top-0 z-30">
      {/* Left side: Hamburger (Mobile) + Global Admin Search */}
      <div className="flex items-center gap-2 sm:gap-3 flex-1 max-w-xl">
        {/* Mobile Hamburger to slide open Sidebar */}
        <button
          onClick={toggleSidebar}
          className="p-2 text-[#181614] hover:bg-[#F9F7F3] rounded-xl lg:hidden transition-colors shrink-0"
          aria-label="Open navigation sidebar"
          title="Open menu"
        >
          <Menu className="w-5 h-5" strokeWidth={1.75} />
        </button>

        {/* Global Admin Search Pill */}
        <form onSubmit={handleGlobalSearch} className="relative w-full max-w-[200px] xs:max-w-[260px] sm:max-w-xs md:max-w-md">
          <Search
            className="absolute left-3.5 top-3 w-4 h-4 text-[#9CA3AF] pointer-events-none"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search orders, customers..."
            className="w-full h-10 pl-9 sm:pl-10 pr-3 sm:pr-4 bg-[#F9F7F3] rounded-full text-xs text-[#181614] border border-[#EBE5DB] placeholder:text-[#9CA3AF] focus:bg-white focus:border-[#C9A227] focus:outline-none transition-all"
          />
        </form>
      </div>

      {/* Right side: DB Sync Status + View Store + Notifications + Admin User Dropdown */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {dbConnected === false && (
          <span
            title={dbStatus || "Supabase database host is unreachable; temporary server fallback active"}
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/30"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#B45309]" />
            DB Offline (Temp Fallback)
          </span>
        )}
        {/* Quick link to public website */}
        <Link
          href="/"
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#736E67] hover:text-[#181614] rounded-full hover:bg-[#F9F7F3] border border-[#EBE5DB] transition-colors"
          title="Go to customer-facing website"
        >
          <Store className="w-3.5 h-3.5 text-[#C9A227]" strokeWidth={1.5} />
          <span className="hidden sm:inline font-medium">Store</span>
        </Link>

        {/* Notification Bell */}
        <div className="relative">
          <button
            className="relative p-2 text-[#736E67] hover:text-[#181614] rounded-full hover:bg-[#F9F7F3] transition-colors"
            aria-label="Notifications"
            onClick={() => setNotifOpen((prev) => !prev)}
          >
            <Bell className="w-4 h-4" strokeWidth={1.5} />
            {recentAlerts.filter((o) => (o.status || "").toLowerCase() === "new").length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#C9A227]" />
            )}
          </button>

          {notifOpen && (
            <div
              className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-floating border border-[#EBE5DB] py-2 z-50"
              onMouseLeave={() => setNotifOpen(false)}
            >
              <div className="px-4 py-2 border-b border-[#EBE5DB] flex items-center justify-between">
                <span className="text-xs font-semibold text-[#181614]">Recent Order Alerts</span>
                <Link
                  href="/admin/orders"
                  onClick={() => setNotifOpen(false)}
                  className="text-[11px] text-[#C9A227] font-medium hover:underline"
                >
                  View All
                </Link>
              </div>
              {recentAlerts.length === 0 ? (
                <div className="px-4 py-4 text-xs text-[#736E67]">No recent order alerts</div>
              ) : (
                <div className="max-h-64 overflow-y-auto divide-y divide-[#F9F7F3]">
                  {recentAlerts.map((ord) => (
                    <Link
                      key={ord.id}
                      href={`/admin/orders?q=${encodeURIComponent(String(ord.order_number))}`}
                      onClick={() => setNotifOpen(false)}
                      className="block px-4 py-2.5 hover:bg-[#F9F7F3] transition-colors"
                    >
                      <div className="flex items-center justify-between text-xs font-medium text-[#181614]">
                        <span>Order #{ord.order_number}</span>
                        <span>₹ {Number(ord.total || 0).toLocaleString("en-IN")}</span>
                      </div>
                      <p className="text-[11px] text-[#736E67] truncate">
                        {(ord.shipping_address as any)?.name || ord.email}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Admin Profile Dropdown */}
        <div className="relative">
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 p-1 sm:p-1.5 sm:pr-2.5 rounded-full hover:bg-[#F9F7F3] transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-[#181614] text-white text-xs font-medium flex items-center justify-center">
              AD
            </div>
            <span className="text-xs font-medium text-[#181614] hidden md:inline">
              {adminUser.name}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[#736E67] hidden md:inline" strokeWidth={1.5} />
          </button>

          {dropdownOpen && (
            <div
              className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-floating border border-[#EBE5DB] py-2 z-50 animate-in fade-in duration-100"
              onMouseLeave={() => setDropdownOpen(false)}
            >
              <div className="px-4 py-2 border-b border-[#EBE5DB]">
                <p className="text-xs font-semibold text-[#181614]">{adminUser.name}</p>
                {adminUser.email && (
                  <p className="text-[10px] text-[#736E67] truncate">{adminUser.email}</p>
                )}
              </div>
              <Link
                href="/"
                className="w-full flex items-center gap-2 px-4 py-2 text-xs text-[#181614] hover:bg-[#F9F7F3] transition-colors"
                onClick={() => setDropdownOpen(false)}
              >
                <Store className="w-3.5 h-3.5 text-[#C9A227]" strokeWidth={1.5} />
                <span>Customer Storefront</span>
              </Link>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-4 py-2 text-xs text-[#DC2626] hover:bg-[#FEE2E2]/40 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
