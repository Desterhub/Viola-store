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
  description: "Curated premium audio & AV systems: Projectors, Turntables, Amplifiers, Streamers, AV Receivers, Speakers, Subwoofers, Home Automation, and Cables.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={poppins.variable}>
      <body className="min-h-screen flex flex-col bg-white text-[#111111] antialiased font-sans relative">
        {/* Global VIOLA Trademark Background */}
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden"
          style={{
            backgroundImage: "url('/images/viola-trademark-bg.jpg')",
            backgroundSize: "cover",
            backgroundPosition: "center center",
            backgroundRepeat: "no-repeat",
            opacity: 0.78,
          }}
        />
        <div className="relative z-10 flex-1 flex flex-col w-full min-w-0">
          {children}
        </div>
        <SlideOverCart />
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
