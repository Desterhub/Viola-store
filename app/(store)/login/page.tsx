"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Lock, ArrowRight } from "lucide-react";
import { loginSchema, type LoginFormValues } from "@/lib/validators/auth";
import { PillButton } from "@/components/common/PillButton";
import { Logo } from "@/components/common/Logo";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/account/orders";
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  const {
    register,
    handleSubmit,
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

      toast.success("Welcome back to VIOLA");
      router.push(next);
      router.refresh();
    } catch {
      toast.error("Failed to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-[#F3F4F6] rounded-3xl p-8 sm:p-10 border border-[#E5E7EB]">
      <div className="text-center space-y-2 mb-8">
        <Logo size="lg" />
        <h1 className="text-xl font-medium text-[#111111] pt-2">Welcome Back</h1>
        <p className="text-xs text-[#6B7280]">
          Sign in to access your orders, saved addresses, and wishlist.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#111111] mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <Mail className="absolute left-4 top-3.5 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
            <input
              type="email"
              {...register("email")}
              placeholder="name@example.com"
              className="w-full h-11 pl-11 pr-4 bg-white rounded-full text-xs text-[#111111] border border-[#E5E7EB] focus:outline-none focus:border-[#111111] transition-colors"
            />
          </div>
          {errors.email && (
            <p className="text-[11px] text-[#DC2626] mt-1 pl-3">{errors.email.message}</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-medium text-[#111111]">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-[11px] text-[#6B7280] hover:text-[#111111] transition-colors"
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
              className="w-full h-11 pl-11 pr-4 bg-white rounded-full text-xs text-[#111111] border border-[#E5E7EB] focus:outline-none focus:border-[#111111] transition-colors"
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

      <div className="text-center pt-6 mt-6 border-t border-[#E5E7EB] text-xs text-[#6B7280]">
        Don't have an account?{" "}
        <Link href="/signup" className="font-semibold text-[#111111] hover:underline">
          Create an Account
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <Suspense fallback={<div className="text-xs text-[#6B7280]">Loading...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
