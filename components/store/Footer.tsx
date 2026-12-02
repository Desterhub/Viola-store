import React from "react";
import Link from "next/link";
import { Mail, Phone, MapPin, Clock, MessageCircle, Instagram, Youtube, Facebook } from "lucide-react";
import { Logo } from "@/components/common/Logo";

const WHATSAPP_URL =
  "https://wa.me/918424034536?text=Hello%20VIOLA%20Audio%2C%20I%20would%20like%20assistance%20regarding%20your%20audio%20systems.";

export function Footer() {
  return (
    <footer className="w-full overflow-x-clip bg-[#F8F6F2]/88 backdrop-blur-sm border-t border-[#EBE5DB] py-10 mt-auto">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
        {/* Six blocks in one row on desktop, 2-col on mobile */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 pb-8 border-b border-[#EBE5DB]">
          {/* 1. Brand Block */}
          <div className="col-span-2 sm:col-span-1 lg:col-span-1 space-y-3">
            <Logo size="md" />
            <p className="text-[12px] text-[#736E67] leading-relaxed">
              Premium Audio.
              <br />
              For a More Meaningful Everyday.
            </p>
          </div>

          {/* 2. Shop Links */}
          <div className="space-y-2.5">
            <h4 className="text-[13px] font-semibold text-[#181614]">
              Shop
            </h4>
            <ul className="space-y-1.5 text-[12px] text-[#6B7280]">
              <li>
                <Link href="/shop/projectors" className="hover:text-[#111111] transition-colors">
                  Projectors
                </Link>
              </li>
              <li>
                <Link href="/shop/turntables" className="hover:text-[#111111] transition-colors">
                  Turntables
                </Link>
              </li>
              <li>
                <Link href="/shop/amplifiers" className="hover:text-[#111111] transition-colors">
                  Amplifiers
                </Link>
              </li>
              <li>
                <Link href="/shop/streamers" className="hover:text-[#111111] transition-colors">
                  Streamers
                </Link>
              </li>
              <li>
                <Link href="/shop/av-receivers" className="hover:text-[#111111] transition-colors">
                  AV Receivers
                </Link>
              </li>
              <li>
                <Link href="/shop/speakers" className="hover:text-[#111111] transition-colors">
                  Speakers
                </Link>
              </li>
              <li>
                <Link href="/shop/subwoofers" className="hover:text-[#111111] transition-colors">
                  Subwoofers
                </Link>
              </li>
              <li>
                <Link href="/shop/home-automation" className="hover:text-[#111111] transition-colors">
                  Home Automation
                </Link>
              </li>
              <li>
                <Link href="/shop/cables" className="hover:text-[#111111] transition-colors">
                  Cables
                </Link>
              </li>
            </ul>
          </div>

          {/* 3. Support Links */}
          <div className="space-y-2.5">
            <h4 className="text-[13px] font-semibold text-[#111111]">
              Support
            </h4>
            <ul className="space-y-1.5 text-[12px] text-[#6B7280]">
              <li>
                <Link href="/faqs" className="hover:text-[#111111] transition-colors">
                  FAQs
                </Link>
              </li>
              <li>
                <Link href="/shipping" className="hover:text-[#111111] transition-colors">
                  Shipping & Delivery
                </Link>
              </li>
              <li>
                <Link href="/returns" className="hover:text-[#111111] transition-colors">
                  Returns & Refunds
                </Link>
              </li>
              <li>
                <Link href="/warranty" className="hover:text-[#111111] transition-colors">
                  Warranty
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#111111] transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* 4. About Links (Includes Blogs) */}
          <div className="space-y-2.5">
            <h4 className="text-[13px] font-semibold text-[#111111]">
              About
            </h4>
            <ul className="space-y-1.5 text-[12px] text-[#6B7280]">
              <li>
                <Link href="/about" className="hover:text-[#111111] transition-colors">
                  Our Story
                </Link>
              </li>
              <li>
                <Link href="/brands" className="hover:text-[#111111] transition-colors">
                  Brands
                </Link>
              </li>
              <li>
                <Link href="/blogs" className="hover:text-[#111111] transition-colors">
                  Blogs
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#111111] transition-colors">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#111111] transition-colors">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>

          {/* 5. Get in Touch */}
          <div className="col-span-2 sm:col-span-1 space-y-2.5 min-w-0">
            <h4 className="text-[13px] font-semibold text-[#111111]">
              Get in Touch
            </h4>
            <ul className="space-y-2 text-[12px] text-[#6B7280]">
              <li className="flex items-center gap-2 min-w-0">
                <Mail className="w-3.5 h-3.5 text-[#111111] shrink-0" strokeWidth={1.25} />
                <a
                  href="mailto:redefineaudio@gmail.com"
                  className="hover:text-[#111111] transition-colors break-all"
                >
                  redefineaudio@gmail.com
                </a>
              </li>
              <li className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#15803D] hover:text-[#166534] font-medium transition-colors"
                  title="Chat directly on WhatsApp"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                  <span>+91 84240 34536</span>
                </a>
                <span className="text-[10px] text-[#9CA3AF]">•</span>
                <a
                  href="tel:+918424034536"
                  className="inline-flex items-center gap-1 text-[11px] text-[#6B7280] hover:text-[#111111] underline"
                  title="Call directly"
                >
                  <Phone className="w-3 h-3 shrink-0" strokeWidth={1.25} />
                  <span>Call</span>
                </a>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="w-3.5 h-3.5 text-[#111111] shrink-0 mt-0.5" strokeWidth={1.25} />
                <span className="leading-snug">
                  Mon – Sat: 11:00 AM – 8:40 PM<br />
                  Sunday: 11:00 AM – 6:00 PM
                </span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#111111] shrink-0 mt-0.5" strokeWidth={1.25} />
                <span>Mumbai, India</span>
              </li>
            </ul>
          </div>

          {/* 6. Follow Us */}
          <div className="space-y-2.5">
            <h4 className="text-[13px] font-semibold text-[#111111]">
              Follow Us
            </h4>
            <div className="flex items-center gap-3 pt-1">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="p-1 text-[#111111] hover:text-gold transition-colors"
                aria-label="Instagram"
              >
                <Instagram className="w-4 h-4" strokeWidth={1.25} />
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noopener noreferrer"
                className="p-1 text-[#111111] hover:text-gold transition-colors"
                aria-label="YouTube"
              >
                <Youtube className="w-4 h-4" strokeWidth={1.25} />
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                className="p-1 text-[#111111] hover:text-gold transition-colors"
                aria-label="Facebook"
              >
                <Facebook className="w-4 h-4" strokeWidth={1.25} />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-[11px] text-[#9CA3AF] gap-3">
          <p>© {new Date().getFullYear()} VIOLA Audio. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="/terms" className="hover:text-[#6B7280]">
              Terms of Service
            </Link>
            <span>•</span>
            <Link href="/privacy" className="hover:text-[#6B7280]">
              Privacy Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
