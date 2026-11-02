"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search, Bell, ChevronDown, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

export function AdminTopbar() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [adminUser, setAdminUser] = useState({ name: "Administrator", email: "" });
  const supabase = createClient();

  useEffect(() => {
    async function loadAdminInfo() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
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
        }
      } catch {
        // Fallback
      }
    }
    loadAdminInfo();
  }, [supabase]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success("Logged out successfully");
    router.push("/login");
    router.refresh();
  };

  return (
    <header className="h-16 bg-white border-b border-[#EBE5DB] px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
      {/* Global Admin Search Pill */}
      <div className="relative w-80 lg:w-96">
        <Search
          className="absolute left-3.5 top-3 w-4 h-4 text-[#9CA3AF] pointer-events-none"
          strokeWidth={1.5}
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search orders, products, customers..."
          className="w-full h-10 pl-10 pr-4 bg-[#F9F7F3] rounded-full text-xs text-[#181614] border border-[#EBE5DB] placeholder:text-[#9CA3AF] focus:bg-white focus:border-[#C9A227] focus:outline-none transition-all"
        />
      </div>

      {/* Right side: Notifications Bell & Admin User Dropdown */}
      <div className="flex items-center gap-4">
        {/* Notification Bell */}
        <button
          className="relative p-2 text-[#736E67] hover:text-[#181614] rounded-full hover:bg-[#F9F7F3] transition-colors"
          aria-label="Notifications"
          onClick={() => toast.info("No unread admin notifications")}
        >
          <Bell className="w-4 h-4" strokeWidth={1.5} />
        </button>

        {/* Admin Profile Dropdown */}
        <div className="relative">
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2.5 p-1.5 pr-2.5 rounded-full hover:bg-[#F9F7F3] transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-[#181614] text-white text-xs font-medium flex items-center justify-center">
              AD
            </div>
            <span className="text-xs font-medium text-[#181614]">{adminUser.name}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#736E67]" strokeWidth={1.5} />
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
