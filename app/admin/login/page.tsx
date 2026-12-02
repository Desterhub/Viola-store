"use client";

import React, { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { User, Lock, ShieldCheck, ArrowRight, AlertCircle, Eye, EyeOff } from "lucide-react";
import { PillButton } from "@/components/common/PillButton";
import { Logo } from "@/components/common/Logo";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/admin/dashboard";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
        toast.error(data.error || "Authentication failed.");
        return;
      }

      if (data.role !== "admin" && data.role !== "staff") {
        setErrorMsg("Access denied. Administrator privileges required.");
        toast.error("Access denied. Admin credentials required.");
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
      toast.success("Welcome to VIOLA Admin Portal");
      window.location.assign(next);
    } catch {
      setErrorMsg("An error occurred during authentication.");
      toast.error("Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white rounded-3xl p-8 sm:p-10 border border-[#EBE5DB] shadow-subtle">
      <div className="text-center space-y-2 mb-8">
        <Logo size="lg" />
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#F9F7F3] text-[#181614] rounded-full text-xs font-medium mt-3 border border-[#EBE5DB]">
          <ShieldCheck className="w-3.5 h-3.5 text-gold" />
          <span>Store Administration Portal</span>
        </div>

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
            Admin Username
          </label>
          <div className="relative">
            <User className="absolute left-4 top-3.5 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. harsh"
              required
              autoCapitalize="none"
              autoCorrect="off"
              className="w-full h-11 pl-11 pr-4 bg-[#F9F7F3] rounded-full text-xs text-[#181614] border border-[#EBE5DB] focus:bg-white focus:border-[#C9A227] focus:outline-none transition-all"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#181614] mb-1.5">
            Password
          </label>
          <div className="relative">
            <Lock className="absolute left-4 top-3.5 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full h-11 pl-11 pr-11 bg-[#F9F7F3] rounded-full text-xs text-[#181614] border border-[#EBE5DB] focus:bg-white focus:border-[#C9A227] focus:outline-none transition-all"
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
            Sign In to Admin
          </PillButton>
        </div>
      </form>

      <div className="mt-8 pt-6 border-t border-[#EBE5DB] text-center">
        <p className="text-[11px] text-[#9CA3AF]">
          Authorized personnel only. All access attempts are logged.
        </p>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen bg-[#F8F6F2] flex flex-col items-center justify-center p-4">
      <Suspense fallback={<div className="text-xs text-[#736E67]">Loading...</div>}>
        <AdminLoginForm />
      </Suspense>
    </div>
  );
}
