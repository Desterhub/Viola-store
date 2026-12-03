"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { User, Mail, Phone, Lock, ArrowRight, Eye, EyeOff } from "lucide-react";
import { signupSchema, type SignupFormValues } from "@/lib/validators/auth";
import { PillButton } from "@/components/common/PillButton";
import { Logo } from "@/components/common/Logo";
import { createClient } from "@/lib/supabase/client";
import { useAdminStore } from "@/hooks/useAdminStore";
import { toast } from "sonner";

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const supabase = createClient();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = async (values: SignupFormValues) => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: values.fullName,
          email: values.email,
          phone: values.phone,
          password: values.password,
        }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        toast.error(data.error || "Failed to create account.");
        return;
      }

      // Synchronize session with browser client when Supabase session was issued
      if (data.session) {
        await supabase.auth.setSession(data.session);
      }

      useAdminStore.getState().recordCustomerSignup({
        email: values.email,
        name: values.fullName,
        phone: values.phone,
      });

      window.dispatchEvent(new Event("viola-auth-changed"));
      toast.success("Account created successfully! Welcome to VIOLA.");
      const destination = nextParam || "/";
      window.location.assign(destination);
    } catch {
      toast.error("Failed to create account. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-[#F9F7F3] rounded-3xl p-8 sm:p-10 border border-[#EBE5DB] shadow-subtle">
      <div className="text-center space-y-2 mb-8">
        <Logo size="lg" />
        <h1 className="text-xl font-medium text-[#181614] pt-2">Join VIOLA</h1>
        <p className="text-xs text-[#736E67]">
          Experience the finest in audio engineering and craftsmanship.
        </p>

        {nextParam === "/checkout" && (
          <div className="p-3 bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] rounded-xl text-xs flex items-center gap-2 text-left mt-3">
            <Lock className="w-4 h-4 shrink-0 text-[#C9A227]" />
            <span>Create your account to complete your purchase.</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#111111] mb-1.5">
            Full Name *
          </label>
          <div className="relative">
            <User className="absolute left-4 top-3.5 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
            <input
              type="text"
              placeholder="e.g. Rahul Sharma"
              {...register("fullName")}
              className="w-full h-11 pl-11 pr-4 bg-white rounded-full text-xs text-[#111111] border border-[#E5DFD3] focus:outline-none focus:border-[#C9A227] transition-colors"
            />
          </div>
          {errors.fullName && (
            <p className="text-[11px] text-[#DC2626] mt-1 pl-3">{errors.fullName.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#111111] mb-1.5">
            Email Address *
          </label>
          <div className="relative">
            <Mail className="absolute left-4 top-3.5 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
            <input
              type="email"
              placeholder="rahul@example.com"
              {...register("email")}
              className="w-full h-11 pl-11 pr-4 bg-white rounded-full text-xs text-[#111111] border border-[#E5DFD3] focus:outline-none focus:border-[#C9A227] transition-colors"
            />
          </div>
          {errors.email && (
            <p className="text-[11px] text-[#DC2626] mt-1 pl-3">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#111111] mb-1.5">
            Phone Number *
          </label>
          <div className="relative">
            <Phone className="absolute left-4 top-3.5 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
            <input
              type="tel"
              placeholder="+91 98765 43210"
              {...register("phone")}
              className="w-full h-11 pl-11 pr-4 bg-white rounded-full text-xs text-[#111111] border border-[#E5DFD3] focus:outline-none focus:border-[#C9A227] transition-colors"
            />
          </div>
          {errors.phone && (
            <p className="text-[11px] text-[#DC2626] mt-1 pl-3">{errors.phone.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#111111] mb-1.5">
            Password *
          </label>
          <div className="relative">
            <Lock className="absolute left-4 top-3.5 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
            <input
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              {...register("password")}
              className="w-full h-11 pl-11 pr-11 bg-white rounded-full text-xs text-[#111111] border border-[#E5DFD3] focus:outline-none focus:border-[#C9A227] transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-3 text-[#9CA3AF] hover:text-[#111111] transition-colors p-0.5"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <Eye className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>
          </div>
          {errors.password && (
            <p className="text-[11px] text-[#DC2626] mt-1 pl-3">{errors.password.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#111111] mb-1.5">
            Confirm Password *
          </label>
          <div className="relative">
            <Lock className="absolute left-4 top-3.5 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
            <input
              type={showConfirmPassword ? "text" : "password"}
              placeholder="••••••••"
              {...register("confirmPassword")}
              className="w-full h-11 pl-11 pr-11 bg-white rounded-full text-xs text-[#111111] border border-[#E5DFD3] focus:outline-none focus:border-[#C9A227] transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3.5 top-3 text-[#9CA3AF] hover:text-[#111111] transition-colors p-0.5"
              aria-label={showConfirmPassword ? "Hide password" : "Show password"}
            >
              {showConfirmPassword ? (
                <EyeOff className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <Eye className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="text-[11px] text-[#DC2626] mt-1 pl-3">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        <div className="pt-2">
          <PillButton
            type="submit"
            variant="primary"
            className="w-full"
            isLoading={loading}
            icon={<ArrowRight className="w-4 h-4" strokeWidth={1.5} />}
            iconPosition="right"
          >
            Create Account
          </PillButton>
        </div>
      </form>

      <div className="text-center pt-6 mt-6 border-t border-[#E5E7EB] text-xs text-[#6B7280]">
        Already have an account?{" "}
        <Link
          href={nextParam ? `/login?next=${encodeURIComponent(nextParam)}` : "/login"}
          className="font-semibold text-[#111111] hover:underline"
        >
          Sign In
        </Link>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 bg-white">
      <Suspense fallback={<div className="text-xs text-[#736E67]">Loading...</div>}>
        <SignupForm />
      </Suspense>
    </div>
  );
}
