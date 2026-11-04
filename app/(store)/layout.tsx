import React from "react";
import { UtilityBar } from "@/components/store/UtilityBar";
import { Header } from "@/components/store/Header";
import { Footer } from "@/components/store/Footer";
import { CompareDrawer } from "@/components/store/CompareDrawer";

export default function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <UtilityBar />
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <CompareDrawer />
    </div>
  );
}
