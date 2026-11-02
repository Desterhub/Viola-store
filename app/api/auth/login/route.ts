import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username and password are required" },
        { status: 400 }
      );
    }

    const trimmedUser = username.trim();
    let emailToUse = trimmedUser;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

    // If no @ is in username, resolve username to email
    if (!trimmedUser.includes("@")) {
      if (trimmedUser.toLowerCase() === "admin") {
        emailToUse = "admin@violaaudio.in";
      } else {
        const adminSupabase = createAdminClient(supabaseUrl, serviceRoleKey);

        // 1. Search profiles by full_name
        const { data: profile } = await adminSupabase
          .from("profiles")
          .select("id")
          .ilike("full_name", trimmedUser)
          .maybeSingle();

        if (profile?.id) {
          const { data: userData } = await adminSupabase.auth.admin.getUserById(profile.id);
          if (userData?.user?.email) {
            emailToUse = userData.user.email;
          }
        } else {
          // 2. Search auth.users by email prefix
          const { data: userList } = await adminSupabase.auth.admin.listUsers({
            perPage: 100,
          });
          const match = userList?.users?.find(
            (u) =>
              u.email?.toLowerCase().split("@")[0] === trimmedUser.toLowerCase() ||
              u.user_metadata?.username?.toLowerCase() === trimmedUser.toLowerCase()
          );

          if (match?.email) {
            emailToUse = match.email;
          }
        }
      }
    }

    const cookieStore = cookies();
    const supabase = createServerClient(
      supabaseUrl,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              );
            } catch {
              // Ignore in route handlers
            }
          },
        },
      }
    );

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: emailToUse,
      password,
    });

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: authError?.message || "Invalid username or password" },
        { status: 401 }
      );
    }

    // Get user role
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_blocked")
      .eq("id", authData.user.id)
      .maybeSingle();

    if (profile?.is_blocked) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: "This account has been deactivated" },
        { status: 403 }
      );
    }

    const role = profile?.role || "customer";
    const redirectUrl = role === "admin" || role === "staff" ? "/admin" : "/";

    return NextResponse.json({
      success: true,
      role,
      redirectUrl,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Authentication error" },
      { status: 500 }
    );
  }
}
