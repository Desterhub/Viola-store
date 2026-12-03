import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createClient as createAdminClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { createFastSupabaseFetch } from "@/lib/supabase/fetch";
import {
  buildMergedCustomersDirectory,
  upsertFallbackCustomer,
} from "@/lib/fallback/customers-store";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_TTL_SECONDS,
  createAdminSessionToken,
  createUserSessionToken,
  getFallbackAccounts,
  hashFallbackPassword,
  isSupabaseReachabilityError,
  USER_SESSION_COOKIE,
} from "@/lib/auth/admin-session";

const ADMIN_EMAIL = "harsh@violaaudio.in";
const ADMIN_USERNAME = "harsh";
const ADMIN_PASS = "240405";

async function createFallbackAdminResponse(request?: NextRequest) {
  const token = await createAdminSessionToken();
  const response = NextResponse.json({
    success: true,
    email: ADMIN_EMAIL,
    role: "admin",
    redirectUrl: "/admin/dashboard",
    fallbackAdmin: true,
  });

  response.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_SESSION_TTL_SECONDS,
  });
  if (request) {
    request.cookies.getAll().forEach((c) => {
      if (c.name.startsWith("sb-")) {
        response.cookies.set(c.name, "", { path: "/", maxAge: 0 });
      }
    });
  }
  response.cookies.set(USER_SESSION_COOKIE, "", { path: "/", maxAge: 0 });

  return response;
}

async function tryFallbackCustomerLogin(
  request: NextRequest,
  usernameOrEmail: string,
  password: string
) {
  const accounts = await getFallbackAccounts(request.cookies);
  const needle = usernameOrEmail.trim().toLowerCase();
  const matched = accounts.find(
    (acct) =>
      acct.email.toLowerCase() === needle ||
      acct.fullName.toLowerCase() === needle ||
      acct.email.toLowerCase().split("@")[0] === needle ||
      (acct.phone && acct.phone === usernameOrEmail.trim())
  );

  if (!matched) {
    return NextResponse.json(
      {
        error:
          "No account found with this email or username. Please check your spelling or click 'Create an Account'.",
      },
      { status: 404 }
    );
  }

  const candidateHash = await hashFallbackPassword(password, matched.salt);
  if (candidateHash !== matched.passwordHash) {
    return NextResponse.json(
      {
        error:
          "Incorrect password. Please check your password or use 'Forgot Password?' to reset it.",
      },
      { status: 401 }
    );
  }

  const existingRecord = buildMergedCustomersDirectory({}).find(
    (c) => c.email.toLowerCase() === matched.email.toLowerCase()
  );
  if (existingRecord?.isBlocked) {
    return NextResponse.json(
      { error: "This account has been deactivated" },
      { status: 403 }
    );
  }

  upsertFallbackCustomer({
    id: matched.id,
    email: matched.email,
    fullName: matched.fullName,
    phone: matched.phone,
  });

  const token = await createUserSessionToken({
    id: matched.id,
    email: matched.email,
    fullName: matched.fullName,
    phone: matched.phone,
  });

  const response = NextResponse.json({
    success: true,
    email: matched.email,
    role: "customer",
    redirectUrl: "/",
    fallbackUser: true,
  });

  response.cookies.set(USER_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_SESSION_TTL_SECONDS,
  });
  response.cookies.set(ADMIN_SESSION_COOKIE, "", { path: "/", maxAge: 0 });

  return response;
}

async function findUserByEmail(
  adminSupabase: SupabaseClient,
  email: string
): Promise<{ user: User | null; error?: unknown }> {
  const target = email.toLowerCase();
  let page = 1;
  while (true) {
    const { data, error } = await adminSupabase.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error) return { user: null, error };
    const users = data?.users ?? [];
    const found = users.find((u) => u.email?.toLowerCase() === target);
    if (found) return { user: found };
    if (users.length < 200) return { user: null };
    page += 1;
  }
}

async function ensureConfiguredAdmin(
  adminSupabase: SupabaseClient
): Promise<{ user: User | null; error?: unknown; errorMessage?: string }> {
  const lookup = await findUserByEmail(adminSupabase, ADMIN_EMAIL);
  if (lookup.error) {
    const msg = (lookup.error as { message?: string })?.message || "Failed to query users";
    return { user: null, error: lookup.error, errorMessage: msg };
  }

  let adminUser = lookup.user;

  if (!adminUser) {
    const { data: created, error: createError } = await adminSupabase.auth.admin.createUser({
      email: ADMIN_EMAIL,
      password: ADMIN_PASS,
      email_confirm: true,
      user_metadata: { full_name: "Harsh", username: ADMIN_USERNAME },
    });
    if (createError) {
      return { user: null, error: createError, errorMessage: createError.message };
    }
    adminUser = created?.user ?? (await findUserByEmail(adminSupabase, ADMIN_EMAIL)).user;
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
      return { user: null, error: updateError, errorMessage: updateError.message };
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
      return { user: adminUser, error: profileError, errorMessage: profileError.message };
    }
  }

  const legacy = await findUserByEmail(adminSupabase, "admin@violaaudio.in");
  if (legacy.user) {
    await adminSupabase
      .from("profiles")
      .update({ role: "customer", is_blocked: true })
      .eq("id", legacy.user.id);
  }

  return { user: adminUser };
}

export async function POST(request: NextRequest) {
  let isConfiguredAdminAttempt = false;
  let trimmedUser = "";
  let passwordValue = "";

  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username and password are required" },
        { status: 400 }
      );
    }

    trimmedUser = String(username).trim();
    passwordValue = String(password);
    let emailToUse = trimmedUser;

    // Block legacy default admin alias/account
    if (
      trimmedUser.toLowerCase() === "admin" ||
      trimmedUser.toLowerCase() === "admin@violaaudio.in"
    ) {
      return NextResponse.json({ error: "Invalid login credentials." }, { status: 401 });
    }

    isConfiguredAdminAttempt =
      (trimmedUser.toLowerCase() === ADMIN_USERNAME ||
        trimmedUser.toLowerCase() === ADMIN_EMAIL) &&
      passwordValue === ADMIN_PASS;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

    if (!supabaseUrl || supabaseUrl.includes("placeholder") || !anonKey || !serviceRoleKey) {
      if (isConfiguredAdminAttempt) {
        return await createFallbackAdminResponse(request);
      }
      return await tryFallbackCustomerLogin(request, trimmedUser, passwordValue);
    }

    const fastFetch = createFastSupabaseFetch(4000);
    const adminSupabase = createAdminClient(supabaseUrl, serviceRoleKey, {
      global: { fetch: fastFetch },
    });

    // Resolve username to email if no @ provided
    if (!trimmedUser.includes("@")) {
      if (trimmedUser.toLowerCase() === ADMIN_USERNAME) {
        emailToUse = ADMIN_EMAIL;
      } else {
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
          let page = 1;
          while (true) {
            const { data: userList, error: listErr } = await adminSupabase.auth.admin.listUsers({
              page,
              perPage: 200,
            });
            if (listErr) break;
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

    const supabase = createServerClient(supabaseUrl, anonKey, {
      global: { fetch: fastFetch },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>) {
          cookiesToSet.forEach((cookie) => pendingCookies.push(cookie));
        },
      },
    });

    const userLookup = await findUserByEmail(adminSupabase, emailToUse);
    if (userLookup.error && isSupabaseReachabilityError(userLookup.error)) {
      if (isConfiguredAdminAttempt) {
        return await createFallbackAdminResponse(request);
      }
      return await tryFallbackCustomerLogin(request, trimmedUser, passwordValue);
    }

    let existingUser = userLookup.user;

    if (isConfiguredAdminAttempt && !existingUser) {
      const provisioned = await ensureConfiguredAdmin(adminSupabase);
      existingUser = provisioned.user;
      if (!existingUser && provisioned.error) {
        if (isSupabaseReachabilityError(provisioned.error)) {
          return await createFallbackAdminResponse(request);
        }
        return NextResponse.json(
          { error: `Admin account setup failed: ${provisioned.errorMessage}` },
          { status: 500 }
        );
      }
    }

    if (!existingUser) {
      return await tryFallbackCustomerLogin(request, trimmedUser, passwordValue);
    }

    let { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: emailToUse,
      password: passwordValue,
    });

    if (authError && isSupabaseReachabilityError(authError)) {
      if (isConfiguredAdminAttempt) {
        return await createFallbackAdminResponse(request);
      }
      return await tryFallbackCustomerLogin(request, trimmedUser, passwordValue);
    }

    if (authError && isConfiguredAdminAttempt) {
      const provisioned = await ensureConfiguredAdmin(adminSupabase);
      if (provisioned.error) {
        if (isSupabaseReachabilityError(provisioned.error)) {
          return await createFallbackAdminResponse(request);
        }
        return NextResponse.json(
          { error: `Admin account sync failed: ${provisioned.errorMessage}` },
          { status: 500 }
        );
      }
      const retry = await supabase.auth.signInWithPassword({
        email: emailToUse,
        password: passwordValue,
      });
      authData = retry.data;
      authError = retry.error;
    }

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
        password: passwordValue,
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
    const redirectUrl = role === "admin" || role === "staff" ? "/admin/dashboard" : "/";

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

    response.cookies.set(USER_SESSION_COOKIE, "", { path: "/", maxAge: 0 });
    if (role === "admin" || role === "staff") {
      const adminToken = await createAdminSessionToken();
      response.cookies.set(ADMIN_SESSION_COOKIE, adminToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: ADMIN_SESSION_TTL_SECONDS,
      });
    } else {
      upsertFallbackCustomer({
        id: authData.user.id,
        email: emailToUse,
        fullName: authData.user.user_metadata?.full_name || emailToUse.split("@")[0],
        phone: authData.user.user_metadata?.phone || "",
      });
      response.cookies.set(ADMIN_SESSION_COOKIE, "", { path: "/", maxAge: 0 });
    }

    return response;
  } catch (err: any) {
    if (isSupabaseReachabilityError(err)) {
      if (isConfiguredAdminAttempt) {
        return await createFallbackAdminResponse(request);
      }
      if (trimmedUser && passwordValue) {
        return await tryFallbackCustomerLogin(request, trimmedUser, passwordValue);
      }
    }
    return NextResponse.json(
      { error: err?.message || "Authentication error" },
      { status: 500 }
    );
  }
}
