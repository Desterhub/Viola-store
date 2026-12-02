import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createClient as createAdminClient, type SupabaseClient, type User } from "@supabase/supabase-js";

const ADMIN_EMAIL = "harsh@violaaudio.in";
const ADMIN_USERNAME = "harsh";
const ADMIN_PASS = "240405";

async function findUserByEmail(
  adminSupabase: SupabaseClient,
  email: string
): Promise<User | null> {
  const target = email.toLowerCase();
  let page = 1;
  while (true) {
    const { data, error } = await adminSupabase.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error) return null;
    const users = data?.users ?? [];
    const found = users.find((u) => u.email?.toLowerCase() === target);
    if (found) return found;
    if (users.length < 200) return null;
    page += 1;
  }
}

async function ensureConfiguredAdmin(
  adminSupabase: SupabaseClient
): Promise<{ user: User | null; error?: string }> {
  let adminUser = await findUserByEmail(adminSupabase, ADMIN_EMAIL);

  if (!adminUser) {
    const { data: created, error: createError } = await adminSupabase.auth.admin.createUser({
      email: ADMIN_EMAIL,
      password: ADMIN_PASS,
      email_confirm: true,
      user_metadata: { full_name: "Harsh", username: ADMIN_USERNAME },
    });
    if (createError) {
      return { user: null, error: createError.message };
    }
    adminUser = created?.user ?? (await findUserByEmail(adminSupabase, ADMIN_EMAIL));
  } else {
    const { data: updated, error: updateError } = await adminSupabase.auth.admin.updateUserById(
      adminUser.id,
      {
        password: ADMIN_PASS,
        email_confirm: true,
        user_metadata: { full_name: "Harsh", username: ADMIN_USERNAME },
      }
    );
    if (updateError) {
      return { user: null, error: updateError.message };
    }
    if (updated?.user) {
      adminUser = updated.user;
    }
  }

  if (adminUser) {
    const { error: profileError } = await adminSupabase.from("profiles").upsert({
      id: adminUser.id,
      role: "admin",
      full_name: "Harsh",
      is_blocked: false,
    });
    if (profileError) {
      return { user: adminUser, error: profileError.message };
    }
  }

  // Revoke legacy default admin account if present
  const legacyAdmin = await findUserByEmail(adminSupabase, "admin@violaaudio.in");
  if (legacyAdmin) {
    await adminSupabase
      .from("profiles")
      .update({ role: "customer", is_blocked: true })
      .eq("id", legacyAdmin.id);
  }

  return { user: adminUser };
}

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
    const adminSupabase = createAdminClient(supabaseUrl, serviceRoleKey);

    // Block legacy default admin alias/account
    if (
      trimmedUser.toLowerCase() === "admin" ||
      trimmedUser.toLowerCase() === "admin@violaaudio.in"
    ) {
      return NextResponse.json({ error: "Invalid login credentials." }, { status: 401 });
    }

    // Resolve username to email if no @ provided
    if (!trimmedUser.includes("@")) {
      if (trimmedUser.toLowerCase() === ADMIN_USERNAME) {
        emailToUse = ADMIN_EMAIL;
      } else {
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
          // 2. Search auth.users by email prefix, metadata username, or phone
          let page = 1;
          while (true) {
            const { data: userList } = await adminSupabase.auth.admin.listUsers({
              page,
              perPage: 200,
            });
            const users = userList?.users ?? [];
            const match = users.find(
              (u) =>
                u.email?.toLowerCase().split("@")[0] === trimmedUser.toLowerCase() ||
                u.user_metadata?.username?.toLowerCase() === trimmedUser.toLowerCase() ||
                u.phone === trimmedUser
            );
            if (match?.email) {
              emailToUse = match.email;
              break;
            }
            if (users.length < 200) break;
            page += 1;
          }
        }
      }
    }

    const pendingCookies: Array<{ name: string; value: string; options?: any }> = [];

    const supabase = createServerClient(
      supabaseUrl,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>) {
            cookiesToSet.forEach((cookie) => pendingCookies.push(cookie));
          },
        },
      }
    );

    const isConfiguredAdminAttempt =
      emailToUse.toLowerCase() === ADMIN_EMAIL && password === ADMIN_PASS;

    let existingUser = await findUserByEmail(adminSupabase, emailToUse);

    // Ensure configured admin exists and has synced credentials before the existence check
    if (isConfiguredAdminAttempt && !existingUser) {
      const provisioned = await ensureConfiguredAdmin(adminSupabase);
      existingUser = provisioned.user;
      if (!existingUser && provisioned.error) {
        return NextResponse.json(
          { error: `Admin account setup failed: ${provisioned.error}` },
          { status: 500 }
        );
      }
    }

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

    // If configured admin exists in Supabase with stale password/unconfirmed state, sync & retry
    if (authError && isConfiguredAdminAttempt) {
      const provisioned = await ensureConfiguredAdmin(adminSupabase);
      if (provisioned.error) {
        return NextResponse.json(
          { error: `Admin account sync failed: ${provisioned.error}` },
          { status: 500 }
        );
      }
      const retry = await supabase.auth.signInWithPassword({
        email: emailToUse,
        password,
      });
      authData = retry.data;
      authError = retry.error;
    }

    // If Supabase blocked sign in because email was not confirmed, auto-confirm it now
    if (
      authError &&
      (authError.message?.toLowerCase().includes("not confirmed") ||
        (authError as any)?.code === "email_not_confirmed")
    ) {
      await adminSupabase.auth.admin.updateUserById(existingUser.id, {
        email_confirm: true,
      });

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

    // Query role from profiles using admin client so RLS never hides role
    let { data: profile } = await adminSupabase
      .from("profiles")
      .select("role, is_blocked")
      .eq("id", authData.user.id)
      .maybeSingle();

    if (isConfiguredAdminAttempt && (!profile || profile.role !== "admin" || profile.is_blocked)) {
      await adminSupabase.from("profiles").upsert({
        id: authData.user.id,
        role: "admin",
        full_name: "Harsh",
        is_blocked: false,
      });
      profile = { role: "admin", is_blocked: false };
    }

    if (profile?.is_blocked) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: "This account has been deactivated" },
        { status: 403 }
      );
    }

    const role = profile?.role || "customer";
    const redirectUrl = role === "admin" || role === "staff" ? "/admin" : "/";

    const response = NextResponse.json({
      success: true,
      email: emailToUse,
      role,
      redirectUrl,
      session: authData.session,
    });

    pendingCookies.forEach(({ name, value, options }) => {
      response.cookies.set(name, value, options);
    });

    return response;
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Authentication error" },
      { status: 500 }
    );
  }
}
