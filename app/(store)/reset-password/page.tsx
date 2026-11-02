"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, ArrowRight, CheckCircle2, AlertCircle } from "lucide-react";
import { PillButton } from "@/components/common/PillButton";
import { Logo } from "@/components/common/Logo";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const errorParam = searchParams.get("error");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    errorParam ? "The password reset link is invalid or has expired." : null
  );

  const supabase = createClient();

  // Listen for Supabase password recovery event from hash fragment
  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === "PASSWORD_RECOVERY") {
          setErrorMsg(null);
        }
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [supabase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: password,
      });

      if (error) {
        setErrorMsg(error.message);
        toast.error(error.message);
        return;
      }

      setSuccess(true);
      toast.success("Password reset successfully!");

      // Sign out temporary session so they log in with new credentials
      await supabase.auth.signOut();

      setTimeout(() => {
        router.push("/login");
      }, 2000);
    } catch {
      setErrorMsg("Failed to reset password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-[#F9F7F3] rounded-3xl p-8 sm:p-10 border border-[#EBE5DB] shadow-subtle">
      <div className="text-center space-y-2 mb-8">
        <Logo size="lg" />
        <h1 className="text-xl font-medium text-[#181614] pt-2">Set New Password</h1>
        <p className="text-xs text-[#736E67]">
          Enter your new password below to secure your VIOLA account.
        </p>
      </div>

      {success ? (
        <div className="text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#DCFCE7] text-[#15803D] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <p className="text-xs text-[#15803D] font-medium">
            Your password has been updated successfully! Redirecting to login...
          </p>
          <Link href="/login" className="block pt-2">
            <PillButton variant="primary" className="w-full">
              Proceed to Sign In
            </PillButton>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="p-3 bg-[#FEE2E2] text-[#B91C1C] rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#181614] mb-1.5">
              New Password
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-3.5 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
                className="w-full h-11 pl-11 pr-4 bg-white rounded-full text-xs text-[#181614] border border-[#E5DFD3] focus:outline-none focus:border-[#C9A227] transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#181614] mb-1.5">
              Confirm New Password
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-3.5 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
                className="w-full h-11 pl-11 pr-4 bg-white rounded-full text-xs text-[#181614] border border-[#E5DFD3] focus:outline-none focus:border-[#C9A227] transition-colors"
              />
            </div>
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
              Update Password
            </PillButton>
          </div>

          <div className="text-center pt-4">
            <Link
              href="/login"
              className="text-xs text-[#736E67] hover:text-[#181614] transition-colors"
            >
              Back to Sign In
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 bg-white">
      <Suspense fallback={<div className="text-xs text-[#736E67]">Loading...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
