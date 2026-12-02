"use client";

import React from "react";
import Link from "next/link";
import { X, Lock, ShieldCheck, ArrowRight, UserPlus, LogIn } from "lucide-react";
import { PillButton } from "@/components/common/PillButton";

interface AuthPurchaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  nextUrl?: string;
}

export function AuthPurchaseModal({
  isOpen,
  onClose,
  title = "Sign In to Complete Purchase",
  description = "To finalize your order, manage delivery tracking, and receive your GST invoice, please sign in or create your VIOLA account.",
  nextUrl = "/checkout",
}: AuthPurchaseModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E5E7EB] z-10 text-center space-y-5 animate-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 p-2 text-[#9CA3AF] hover:text-[#111111] rounded-full hover:bg-[#F3F4F6] transition-colors"
          aria-label="Close dialog"
        >
          <X className="w-5 h-5" strokeWidth={1.5} />
        </button>

        {/* Header Icon */}
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#C9A227]/10 border border-[#C9A227]/30 flex items-center justify-center text-[#C9A227]">
          <ShieldCheck className="w-7 h-7" strokeWidth={1.5} />
        </div>

        {/* Copy */}
        <div className="space-y-2">
          <h2 className="text-xl font-medium text-[#111111]">{title}</h2>
          <p className="text-xs text-[#6B7280] leading-relaxed max-w-sm mx-auto">
            {description}
          </p>
        </div>

        {/* Benefits badge */}
        <div className="py-2.5 px-3 bg-[#F9F7F3] rounded-2xl border border-[#EBE5DB] flex items-center justify-around text-[11px] text-[#4B5563]">
          <span className="flex items-center gap-1.5 font-medium">
            <Lock className="w-3.5 h-3.5 text-[#16A34A]" />
            Secure Checkout
          </span>
          <span className="text-[#D8D2C5]">|</span>
          <span className="flex items-center gap-1.5 font-medium">
            Order Tracking
          </span>
          <span className="text-[#D8D2C5]">|</span>
          <span className="flex items-center gap-1.5 font-medium">
            Pan-India Delivery
          </span>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2.5 pt-2">
          <Link
            href={`/login?next=${encodeURIComponent(nextUrl)}&reason=purchase`}
            prefetch={true}
            className="w-full h-11 px-6 bg-[#111111] text-white hover:bg-[#222222] rounded-full text-xs font-medium inline-flex items-center justify-center gap-2 transition-all"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In to Proceed</span>
          </Link>

          <Link
            href={`/signup?next=${encodeURIComponent(nextUrl)}`}
            prefetch={true}
            className="w-full h-11 px-6 bg-white text-[#111111] border border-[#111111] hover:bg-[#F9FAFB] rounded-full text-xs font-medium inline-flex items-center justify-center gap-2 transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>Create an Account</span>
          </Link>
        </div>

        {/* Continue browsing dismissal */}
        <div className="pt-1">
          <button
            onClick={onClose}
            className="text-xs text-[#9CA3AF] hover:text-[#111111] transition-colors underline-offset-4 hover:underline"
          >
            Continue Browsing Store
          </button>
        </div>
      </div>
    </div>
  );
}
