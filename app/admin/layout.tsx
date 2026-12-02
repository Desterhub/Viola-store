"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { AdminProvider } from "@/components/admin/AdminContext";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminTopbar } from "@/components/admin/AdminTopbar";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isLoginPage = pathname === "/admin/login";

  if (isLoginPage) {
    return <>{children}</>;
  }

  return (
    <AdminProvider>
      <div className="min-h-screen bg-[#F9FAFB]/70 flex relative overflow-x-hidden">
        {/* Slideable Sidebar (Drawer on mobile, static collapsible on desktop) */}
        <AdminSidebar />

        {/* Main Content Area: Takes 100% width on mobile */}
        <div className="flex-1 flex flex-col min-w-0 w-full">
          <AdminTopbar />
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    </AdminProvider>
  );
}
