"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { User, Lock, ArrowRight, AlertCircle, Eye, EyeOff } from "lucide-react";
import { PillButton } from "@/components/common/PillButton";
import { Logo } from "@/components/common/Logo";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");
  const errorParam = searchParams.get("error");
  const reasonParam = searchParams.get("reason");
  const isPurchaseFlow = reasonParam === "purchase" || nextParam === "/checkout";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    errorParam === "unauthorized" ? "Administrator privileges required to access that area." : null
  );

  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!username.trim() || !password) {
      setErrorMsg("Please enter both username and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        setErrorMsg(data.error || "Invalid username or password.");
        toast.error(data.error || "Invalid username or password.");
        return;
      }

      // Synchronize session with browser client when Supabase session was issued
      if (data.session) {
        await supabase.auth.setSession(data.session);
      } else if (data.email && !data.fallbackAdmin) {
        await supabase.auth.signInWithPassword({
          email: data.email,
          password,
        });
      }

      window.dispatchEvent(new Event("viola-auth-changed"));
      toast.success("Welcome back to VIOLA");

      // Target redirect based on role
      const isAdmin = data.role === "admin" || data.role === "staff";
      let destination = isAdmin ? "/admin/dashboard" : data.redirectUrl || "/";
      if (nextParam && !nextParam.includes("/login")) {
        if (isAdmin || !nextParam.startsWith("/admin")) {
          destination = nextParam === "/admin" && isAdmin ? "/admin/dashboard" : nextParam;
        }
      }

      window.location.assign(destination);
    } catch {
      setErrorMsg("Unable to connect. Please check your credentials.");
      toast.error("Sign-in failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-[#F9F7F3] rounded-3xl p-8 sm:p-10 border border-[#EBE5DB] shadow-subtle">
      <div className="text-center space-y-2 mb-8">
        <Logo size="lg" />
        <h1 className="text-xl font-medium text-[#181614] pt-2">Sign In</h1>
        <p className="text-xs text-[#736E67]">
          Enter your credentials to access the VIOLA platform.
        </p>

        {isPurchaseFlow && !errorMsg && (
          <div className="p-3 bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] rounded-xl text-xs flex items-center gap-2 text-left mt-3">
            <Lock className="w-4 h-4 shrink-0 text-[#C9A227]" />
            <span>Please sign in or create an account to proceed with your order.</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 bg-[#FEE2E2] text-[#B91C1C] rounded-xl text-xs flex items-center gap-2 text-left mt-3">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#181614] mb-1.5">
            Username or Email
          </label>
          <div className="relative">
            <User className="absolute left-4 top-3.5 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. harsh or email address"
              required
              autoCapitalize="none"
              autoCorrect="off"
              className="w-full h-11 pl-11 pr-4 bg-white rounded-full text-xs text-[#181614] border border-[#E5DFD3] focus:outline-none focus:border-[#C9A227] transition-colors"
            />
          </div>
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
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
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

      <div className="text-center pt-6 mt-6 border-t border-[#EBE5DB] text-xs text-[#736E67]">
        Don't have an account?{" "}
        <Link
          href={nextParam ? `/signup?next=${encodeURIComponent(nextParam)}` : "/signup"}
          className="font-semibold text-[#181614] hover:underline"
        >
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
