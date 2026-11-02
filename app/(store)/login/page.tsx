"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Lock, ArrowRight, ShieldCheck, Sparkles } from "lucide-react";
import { loginSchema, type LoginFormValues } from "@/lib/validators/auth";
import { PillButton } from "@/components/common/PillButton";
import { Logo } from "@/components/common/Logo";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const errorParam = searchParams.get("error");
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      if (!data.user) {
        toast.error("Failed to authenticate user.");
        return;
      }

      // Check user role from profiles table
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profile?.role === "admin" || profile?.role === "staff") {
        toast.success("Welcome back, Administrator");
        router.push("/admin");
      } else {
        toast.success("Welcome back to VIOLA");
        const target = next && !next.includes("/login") ? next : "/";
        router.push(target);
      }
      router.refresh();
    } catch {
      toast.error("Failed to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleFillAdmin = () => {
    setValue("email", "admin@violaaudio.in");
    setValue("password", "ViolaAdmin2024!");
    toast.info("Admin demo credentials filled");
  };

  return (
    <div className="w-full max-w-md bg-[#F9F7F3] rounded-3xl p-8 sm:p-10 border border-[#EBE5DB] shadow-subtle">
      <div className="text-center space-y-2 mb-7">
        <Logo size="lg" />
        <h1 className="text-xl font-medium text-[#181614] pt-2">Welcome to VIOLA</h1>
        <p className="text-xs text-[#736E67] max-w-xs mx-auto">
          Sign in to explore curated acoustic spaces, your audio orders, and executive controls.
        </p>

        {errorParam === "unauthorized" && (
          <div className="p-2.5 bg-[#FEE2E2] text-[#B91C1C] rounded-xl text-[11px] font-medium mt-2">
            Administrator privileges required to access that area.
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#181614] mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <Mail className="absolute left-4 top-3.5 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
            <input
              type="email"
              {...register("email")}
              placeholder="name@example.com"
              className="w-full h-11 pl-11 pr-4 bg-white rounded-full text-xs text-[#181614] border border-[#E5DFD3] focus:outline-none focus:border-[#C9A227] transition-colors"
            />
          </div>
          {errors.email && (
            <p className="text-[11px] text-[#DC2626] mt-1 pl-3">{errors.email.message}</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-medium text-[#181614]">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-[11px] text-[#736E67] hover:text-[#181614] transition-colors"
            >
              Forgot Password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="absolute left-4 top-3.5 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
            <input
              type="password"
              {...register("password")}
              placeholder="••••••••"
              className="w-full h-11 pl-11 pr-4 bg-white rounded-full text-xs text-[#181614] border border-[#E5DFD3] focus:outline-none focus:border-[#C9A227] transition-colors"
            />
          </div>
          {errors.password && (
            <p className="text-[11px] text-[#DC2626] mt-1 pl-3">{errors.password.message}</p>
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
            Sign In
          </PillButton>
        </div>
      </form>

      {/* Demo Credentials Quick Switcher */}
      <div className="mt-6 pt-5 border-t border-[#EBE5DB]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] uppercase tracking-wider text-[#736E67] font-medium flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-gold" />
            Quick Demo Access
          </span>
          <button
            type="button"
            onClick={handleFillAdmin}
            className="text-[11px] text-[#C9A227] hover:underline font-medium inline-flex items-center gap-1"
          >
            <ShieldCheck className="w-3 h-3" />
            Fill Admin Credentials
          </button>
        </div>
        <p className="text-[11px] text-[#9CA3AF] leading-relaxed">
          Admin account redirects automatically to <code className="bg-white px-1.5 py-0.5 rounded border border-[#EBE5DB] text-[#181614]">/admin</code>, while customer accounts proceed to the luxury storefront.
        </p>
      </div>

      <div className="text-center pt-5 mt-5 border-t border-[#EBE5DB] text-xs text-[#736E67]">
        Don't have an account?{" "}
        <Link href="/signup" className="font-semibold text-[#181614] hover:underline">
          Create an Account
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 bg-white">
      <Suspense fallback={<div className="text-xs text-[#736E67]">Loading...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
