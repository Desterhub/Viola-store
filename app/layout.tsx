import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import { Toaster } from "sonner";
import { SlideOverCart } from "@/components/store/SlideOverCart";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VIOLA | Premium Audio Store",
  description: "Curated premium audio systems: Amplifiers, Turntables, Speakers, Woofers, and Subwoofers. For a More Meaningful Everyday.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={poppins.variable}>
      <body className="min-h-screen flex flex-col bg-white text-[#111111] antialiased font-sans">
        {children}
        <SlideOverCart />
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
