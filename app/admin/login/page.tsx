"use client";

import React, { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Lock, ShieldCheck, ArrowRight } from "lucide-react";
import { adminLoginSchema, type AdminLoginFormValues } from "@/lib/validators/auth";
import { PillButton } from "@/components/common/PillButton";
import { Logo } from "@/components/common/Logo";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/admin/dashboard";
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AdminLoginFormValues>({
    resolver: zodResolver(adminLoginSchema),
  });

  const onSubmit = async (values: AdminLoginFormValues) => {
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
        toast.error("Authentication failed");
        return;
      }

      // Check user role from profiles table
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role, is_blocked")
        .eq("id", data.user.id)
        .single();

      if (profileError || !profile || !["admin", "staff"].includes(profile.role)) {
        await supabase.auth.signOut();
        toast.error("Access denied. Admin or Staff credentials required.");
        return;
      }

      if (profile.is_blocked) {
        await supabase.auth.signOut();
        toast.error("This account has been deactivated.");
        return;
      }

      toast.success("Welcome to VIOLA Admin Portal");
      router.push(next);
      router.refresh();
    } catch {
      toast.error("An error occurred during authentication.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white rounded-3xl p-8 sm:p-10 border border-[#E5E7EB] shadow-subtle">
      <div className="text-center space-y-2 mb-8">
        <Logo size="lg" />
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#F3F4F6] text-[#111111] rounded-full text-xs font-medium mt-3">
          <ShieldCheck className="w-3.5 h-3.5 text-gold" />
          <span>Store Administration Portal</span>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#111111] mb-1.5">
            Admin Email
          </label>
          <div className="relative">
            <Mail className="absolute left-4 top-3.5 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
            <input
              type="email"
              {...register("email")}
              placeholder="admin@violaaudio.in"
              className="w-full h-11 pl-11 pr-4 bg-[#F3F4F6] rounded-full text-xs text-[#111111] border border-transparent focus:bg-white focus:border-[#111111] focus:outline-none transition-all"
            />
          </div>
          {errors.email && (
            <p className="text-[11px] text-[#DC2626] mt-1 pl-3">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#111111] mb-1.5">
            Password
          </label>
          <div className="relative">
            <Lock className="absolute left-4 top-3.5 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
            <input
              type="password"
              {...register("password")}
              placeholder="••••••••"
              className="w-full h-11 pl-11 pr-4 bg-[#F3F4F6] rounded-full text-xs text-[#111111] border border-transparent focus:bg-white focus:border-[#111111] focus:outline-none transition-all"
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
            Sign In to Admin
          </PillButton>
        </div>
      </form>

      <div className="mt-8 pt-6 border-t border-[#E5E7EB] text-center">
        <p className="text-[11px] text-[#9CA3AF]">
          Authorized personnel only. All access attempts are logged.
        </p>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen bg-[#F3F4F6] flex flex-col items-center justify-center p-4">
      <Suspense fallback={<div className="text-xs text-[#6B7280]">Loading...</div>}>
        <AdminLoginForm />
      </Suspense>
    </div>
  );
}
