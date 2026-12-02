"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, ArrowRight, CheckCircle2, AlertCircle, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { PillButton } from "@/components/common/PillButton";
import { Logo } from "@/components/common/Logo";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const supabase = createClient();

  useEffect(() => {
    async function initRecoverySession() {
      try {
        // 1. If code in query params (PKCE), exchange it
        const code = searchParams.get("code");
        if (code) {
          const { data, error } = await supabase.auth.exchangeCodeForSession(code);
          if (data?.session?.user?.email) {
            setUserEmail(data.session.user.email);
            setSessionReady(true);
            return;
          }
        }

        // 2. Check active session (extracted from hash fragment by createBrowserClient)
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user?.email) {
          setUserEmail(session.user.email);
          setSessionReady(true);
        }
      } catch (err) {
        // Handle gracefully
      }
    }

    initRecoverySession();

    // 3. Listen for Supabase password recovery event from hash fragment
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
          if (session?.user?.email) {
            setUserEmail(session.user.email);
          }
          setSessionReady(true);
          setErrorMsg(null);
        }
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [supabase, searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match. Please check both fields.");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.updateUser({
        password: password,
      });

      if (error) {
        setErrorMsg(error.message);
        toast.error(error.message);
        return;
      }

      setSuccess(true);
      toast.success("Password updated successfully!");

      // Sign out temporary session so they log in cleanly with their new password
      await supabase.auth.signOut();

      setTimeout(() => {
        router.push("/login");
      }, 2500);
    } catch {
      setErrorMsg("Failed to update password. Please try again or request a new reset link.");
      toast.error("Failed to reset password.");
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
          {userEmail ? (
            <span className="inline-flex items-center gap-1 text-[#181614] font-medium bg-[#FAF6EB] px-2.5 py-1 rounded-full border border-[#E8DCB5]">
              <ShieldCheck className="w-3.5 h-3.5 text-gold" />
              Account: {userEmail}
            </span>
          ) : (
            "Enter your new password below to secure your VIOLA account."
          )}
        </p>
      </div>

      {success ? (
        <div className="text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#DCFCE7] text-[#15803D] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <p className="text-xs text-[#15803D] font-medium">
            Your new password has been saved! Redirecting to Sign In...
          </p>
          <Link
            href="/login"
            className="w-full h-11 px-6 bg-[#111111] text-white hover:bg-[#222222] rounded-full text-sm font-medium inline-flex items-center justify-center transition-all mt-2"
          >
            Sign In with New Password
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
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
                className="w-full h-11 pl-11 pr-11 bg-white rounded-full text-xs text-[#181614] border border-[#E5DFD3] focus:outline-none focus:border-[#C9A227] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3 text-[#9CA3AF] hover:text-[#181614] transition-colors p-0.5"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                ) : (
                  <Eye className="w-4 h-4" strokeWidth={1.5} />
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#181614] mb-1.5">
              Confirm New Password
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-3.5 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
              <input
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
                className="w-full h-11 pl-11 pr-11 bg-white rounded-full text-xs text-[#181614] border border-[#E5DFD3] focus:outline-none focus:border-[#C9A227] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3.5 top-3 text-[#9CA3AF] hover:text-[#181614] transition-colors p-0.5"
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              >
                {showConfirmPassword ? (
                  <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                ) : (
                  <Eye className="w-4 h-4" strokeWidth={1.5} />
                )}
              </button>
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
