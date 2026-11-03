import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createClient as createAdminClient } from "@supabase/supabase-js";

export async function POST(request: NextRequest) {
  try {
    const { fullName, email, phone, password } = await request.json();

    if (!fullName || !email || !password) {
      return NextResponse.json(
        { error: "Full name, email, and password are required." },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

    const adminSupabase = createAdminClient(supabaseUrl, serviceRoleKey);

    // 1. Check if an account already exists with this email
    const { data: userList } = await adminSupabase.auth.admin.listUsers({
      perPage: 100,
    });
    const existingUser = userList?.users?.find(
      (u) => u.email?.toLowerCase() === normalizedEmail
    );

    if (existingUser) {
      return NextResponse.json(
        {
          error:
            "An account with this email already exists. Please sign in or use Forgot Password to reset it.",
        },
        { status: 409 }
      );
    }

    // 2. Create the user with email_confirm: true (bypassing confirmation requirement)
    const { data: newUserData, error: createError } =
      await adminSupabase.auth.admin.createUser({
        email: normalizedEmail,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName.trim(),
          phone: phone?.trim() || "",
        },
      });

    if (createError || !newUserData?.user) {
      return NextResponse.json(
        { error: createError?.message || "Failed to create account." },
        { status: 400 }
      );
    }

    const userId = newUserData.user.id;

    // 3. Upsert user profile into profiles table
    await adminSupabase.from("profiles").upsert(
      {
        id: userId,
        full_name: fullName.trim(),
        phone: phone?.trim() || "",
        role: "customer",
      },
      { onConflict: "id" }
    );

    // 4. Initialize session cookies and sign the user in immediately
    let response = NextResponse.json({
      success: true,
      email: normalizedEmail,
      redirectUrl: "/account/orders",
    });

    const supabase = createServerClient(supabaseUrl, anonKey, {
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
    });

    const { data: authData, error: signInError } =
      await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

    response = NextResponse.json({
      success: true,
      email: normalizedEmail,
      session: authData?.session || null,
      redirectUrl: "/account/orders",
    });

    return response;
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Internal server error during account creation." },
      { status: 500 }
    );
  }
}
