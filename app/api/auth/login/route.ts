import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createClient as createAdminClient } from "@supabase/supabase-js";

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

    // Resolve username to email if no @ provided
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
          // 2. Search auth.users by email prefix or phone
          const { data: userList } = await adminSupabase.auth.admin.listUsers({
            perPage: 100,
          });
          const match = userList?.users?.find(
            (u) =>
              u.email?.toLowerCase().split("@")[0] === trimmedUser.toLowerCase() ||
              u.user_metadata?.username?.toLowerCase() === trimmedUser.toLowerCase() ||
              u.phone === trimmedUser
          );

          if (match?.email) {
            emailToUse = match.email;
          }
        }
      }
    }

    // Prepare response object to collect session cookies
    let response = NextResponse.json({
      success: true,
      email: emailToUse,
      role: "customer",
      redirectUrl: "/",
    });

    const supabase = createServerClient(
      supabaseUrl,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>) {
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options)
            );
          },
        },
      }
    );

    const adminSupabase = createAdminClient(supabaseUrl, serviceRoleKey);

    // Check if the user exists in Supabase
    const { data: userList } = await adminSupabase.auth.admin.listUsers({
      perPage: 100,
    });
    const existingUser = userList?.users?.find(
      (u) => u.email?.toLowerCase() === emailToUse.toLowerCase()
    );

    if (!existingUser) {
      return NextResponse.json(
        {
          error:
            "No account found with this email or username. Please check your spelling or click 'Create an Account'.",
        },
        { status: 404 }
      );
    }

    let { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: emailToUse,
      password,
    });

    // If Supabase blocked sign in because email was not confirmed, auto-confirm it now
    if (
      authError &&
      (authError.message?.toLowerCase().includes("not confirmed") ||
        (authError as any)?.code === "email_not_confirmed")
    ) {
      await adminSupabase.auth.admin.updateUserById(existingUser.id, {
        email_confirm: true,
      });

      // Retry sign in
      const retryResult = await supabase.auth.signInWithPassword({
        email: emailToUse,
        password,
      });
      authData = retryResult.data;
      authError = retryResult.error;
    }

    if (authError || !authData.user) {
      return NextResponse.json(
        {
          error:
            "Incorrect password. Please check your password or use 'Forgot Password?' to reset it.",
        },
        { status: 401 }
      );
    }

    // Query role from profiles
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
    // Direct all users (including admin) to the main overall website homepage
    const redirectUrl = "/";

    // Return updated JSON with the properly set session cookies
    response = NextResponse.json({
      success: true,
      email: emailToUse,
      role,
      redirectUrl,
      session: authData.session,
    });

    return response;
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Authentication error" },
      { status: 500 }
    );
  }
}
