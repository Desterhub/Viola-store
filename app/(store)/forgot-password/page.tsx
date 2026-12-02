"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, ArrowLeft } from "lucide-react";
import { forgotPasswordSchema, type ForgotPasswordFormValues } from "@/lib/validators/auth";
import { PillButton } from "@/components/common/PillButton";
import { Logo } from "@/components/common/Logo";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const supabase = createClient();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      setSubmitted(true);
      toast.success("Password reset instructions sent");
    } catch {
      toast.error("Failed to process request. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12 bg-white">
      <div className="w-full max-w-md bg-[#F9F7F3] rounded-3xl p-8 sm:p-10 border border-[#EBE5DB] shadow-subtle">
        <div className="text-center space-y-2 mb-8">
          <Logo size="lg" />
          <h1 className="text-xl font-medium text-[#181614] pt-2">Reset Password</h1>
          <p className="text-xs text-[#736E67]">
            Enter your email and we'll send you instructions to reset your password.
          </p>
        </div>

        {submitted ? (
          <div className="text-center space-y-4">
            <div className="p-4 bg-[#DCFCE7] text-[#15803D] rounded-2xl text-xs font-medium">
              We've sent a password reset link to your email address. Please check your inbox.
            </div>
            <Link
              href="/login"
              className="w-full h-11 px-6 bg-white text-[#111111] border border-[#111111] hover:bg-[#F9FAFB] rounded-full text-sm font-medium inline-flex items-center justify-center transition-all mt-2"
            >
              Back to Sign In
            </Link>
          </div>
        ) : (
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

            <div className="pt-2">
              <PillButton type="submit" variant="primary" className="w-full" isLoading={loading}>
                Send Reset Link
              </PillButton>
            </div>

            <div className="text-center pt-4">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs text-[#6B7280] hover:text-[#111111]"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
