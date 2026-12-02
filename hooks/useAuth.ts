"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";

export interface UserProfile {
  full_name?: string | null;
  phone?: string | null;
  role?: "customer" | "staff" | "admin" | null;
}

let cachedFallbackSession: {
  ts: number;
  data: { authenticated: boolean; user: User | null; profile: UserProfile | null };
} | null = null;
let inflightFallbackCheck: Promise<{
  authenticated: boolean;
  user: User | null;
  profile: UserProfile | null;
}> | null = null;

async function fetchCachedFallbackSession() {
  if (cachedFallbackSession && Date.now() - cachedFallbackSession.ts < 10_000) {
    return cachedFallbackSession.data;
  }
  if (inflightFallbackCheck) {
    return inflightFallbackCheck;
  }
  inflightFallbackCheck = fetch("/api/auth/session", { cache: "no-store" })
    .then(async (res) => {
      if (!res.ok) return { authenticated: false, user: null, profile: null };
      const json = await res.json();
      return {
        authenticated: Boolean(json?.authenticated),
        user: (json?.user as User) || null,
        profile: (json?.profile as UserProfile) || null,
      };
    })
    .catch(() => ({ authenticated: false, user: null, profile: null }))
    .then((result) => {
      cachedFallbackSession = { ts: Date.now(), data: result };
      inflightFallbackCheck = null;
      return result;
    });

  return inflightFallbackCheck;
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const supabase = createClient();

  const fetchProfile = useCallback(async (userId: string) => {
    try {
      const { data } = await supabase
        .from("profiles")
        .select("full_name, phone, role")
        .eq("id", userId)
        .maybeSingle();

      if (data) {
        setProfile(data);
      }
    } catch {
      // Ignore
    }
  }, [supabase]);

  const checkFallbackSession = useCallback(async () => {
    try {
      const data = await fetchCachedFallbackSession();
      if (data.authenticated && data.user) {
        setUser(data.user);
        setProfile(data.profile || { full_name: "Harsh", role: "admin" });
        return true;
      }
    } catch {
      // Ignore
    }
    return false;
  }, []);

  const refresh = useCallback(async () => {
    try {
      // Read local session first (0ms) so guests & fallback users don't trigger slow Supabase requests
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          setUser(user);
          await fetchProfile(user.id);
          return;
        }
      }

      const hasFallback = await checkFallbackSession();
      if (!hasFallback) {
        setUser(null);
        setProfile(null);
      }
    } catch {
      const hasFallback = await checkFallbackSession();
      if (!hasFallback) {
        setUser(null);
        setProfile(null);
      }
    } finally {
      setLoading(false);
    }
  }, [supabase, fetchProfile, checkFallbackSession]);

  useEffect(() => {
    refresh();

    const handleAuthChanged = () => {
      cachedFallbackSession = null;
      refresh();
    };
    window.addEventListener("viola-auth-changed", handleAuthChanged);

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        const currentUser = session?.user ?? null;
        if (currentUser) {
          setUser(currentUser);
          await fetchProfile(currentUser.id);
          setLoading(false);
          return;
        }
        const hasFallback = await checkFallbackSession();
        if (!hasFallback) {
          setUser(null);
          setProfile(null);
        }
        setLoading(false);
      }
    );

    return () => {
      window.removeEventListener("viola-auth-changed", handleAuthChanged);
      authListener?.subscription?.unsubscribe();
    };
  }, [supabase, refresh, fetchProfile, checkFallbackSession]);

  const logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      await supabase.auth.signOut().catch(() => {});
      setUser(null);
      setProfile(null);
      window.location.href = "/";
    } catch {
      window.location.href = "/";
    }
  };

  const role = profile?.role || "customer";
  const isAdmin = role === "admin" || role === "staff";
  const displayName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "User";

  return {
    user,
    profile,
    role,
    isAdmin,
    loading,
    displayName,
    refresh,
    logout,
  };
}
