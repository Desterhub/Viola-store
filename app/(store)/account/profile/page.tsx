"use client";

import React, { useState, useEffect } from "react";
import { User, Mail, Phone, Lock, Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

export default function ProfilePage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Password update states
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const supabase = createClient();

  useEffect(() => {
    let active = true;
    async function fetchUserProfile() {
      try {
        const res = await fetch("/api/account/profile", { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          if (active) {
            setEmail(json.email || "");
            setName(json.full_name || "");
            setPhone(json.phone || "");
          }
          return;
        }

        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user && active) {
          setEmail(user.email || "");
          const { data: profile } = await supabase
            .from("profiles")
            .select("full_name, phone")
            .eq("id", user.id)
            .maybeSingle();

          if (profile) {
            setName(profile.full_name || "");
            setPhone(profile.phone || "");
          }
        }
      } catch {
        // Ignore network errors cleanly so loader never hangs
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchUserProfile();
    return () => {
      active = false;
    };
  }, [supabase]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: name.trim(),
          phone: phone.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update profile");
      toast.success("Profile updated successfully");
    } catch (err: any) {
      toast.error(err.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setUpdatingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;
      toast.success("Password updated successfully!");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      toast.error(err.message || "Failed to update password");
    } finally {
      setUpdatingPassword(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-xs text-[#736E67]">Loading profile...</div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-medium text-[#181614]">
          My Profile
        </h1>
        <p className="text-xs sm:text-sm text-[#736E67] mt-1">
          Manage your personal details and account security.
        </p>
      </div>

      <div className="bg-[#F9F7F3] rounded-3xl p-6 sm:p-8 max-w-2xl border border-[#EBE5DB]">
        <h2 className="text-sm font-medium text-[#181614] mb-4">Personal Details</h2>
        <form onSubmit={handleSave} className="space-y-5 text-xs sm:text-sm">
          <div>
            <label className="block text-xs font-medium text-[#181614] mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.25} />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full h-11 pl-10 pr-4 bg-white border border-[#EBE5DB] rounded-xl text-[#181614] focus:border-[#C9A227] focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#181614] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.25} />
              <input
                type="email"
                value={email}
                disabled
                className="w-full h-11 pl-10 pr-4 bg-[#F3EFE7] border border-[#EBE5DB] rounded-xl text-[#736E67] cursor-not-allowed"
              />
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-1 pl-1">
              Registered email associated with your account.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#181614] mb-1.5">
              Phone Number
            </label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.25} />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +91 98765 43210"
                className="w-full h-11 pl-10 pr-4 bg-white border border-[#EBE5DB] rounded-xl text-[#181614] focus:border-[#C9A227] focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-6 bg-[#181614] text-white hover:bg-black rounded-full text-xs font-medium transition-all disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Details"}
            </button>
          </div>
        </form>
      </div>

      {/* Security & Password */}
      <div className="bg-[#F9F7F3] rounded-3xl p-6 sm:p-8 max-w-2xl border border-[#EBE5DB]">
        <h2 className="text-sm font-medium text-[#181614] mb-1">Account Security</h2>
        <p className="text-xs text-[#736E67] mb-5">
          Update your password to keep your account safe.
        </p>

        <form onSubmit={handleUpdatePassword} className="space-y-4 text-xs sm:text-sm">
          <div>
            <label className="block text-xs font-medium text-[#181614] mb-1.5">
              New Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.25} />
              <input
                type={showPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full h-11 pl-10 pr-11 bg-white border border-[#EBE5DB] rounded-xl text-[#181614] focus:border-[#C9A227] focus:outline-none transition-colors text-xs"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#181614] transition-colors p-1"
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
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.25} />
              <input
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full h-11 pl-10 pr-11 bg-white border border-[#EBE5DB] rounded-xl text-[#181614] focus:border-[#C9A227] focus:outline-none transition-colors text-xs"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#181614] transition-colors p-1"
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
            <button
              type="submit"
              disabled={updatingPassword || !newPassword}
              className="h-10 px-6 bg-[#181614] text-white hover:bg-black rounded-full text-xs font-medium transition-all disabled:opacity-50"
            >
              {updatingPassword ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
