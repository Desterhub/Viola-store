import React from "react";
import { AdminStorefrontBar } from "@/components/store/AdminStorefrontBar";
import { UtilityBar } from "@/components/store/UtilityBar";
import { Header } from "@/components/store/Header";
import { Footer } from "@/components/store/Footer";

export default function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <AdminStorefrontBar />
      <UtilityBar />
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
