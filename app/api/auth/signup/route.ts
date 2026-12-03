import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createFastSupabaseFetch } from "@/lib/supabase/fetch";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_TTL_SECONDS,
  createSalt,
  createUserSessionToken,
  FALLBACK_ACCOUNTS_COOKIE,
  getFallbackAccounts,
  hashFallbackPassword,
  isSupabaseReachabilityError,
  signDataToken,
  USER_SESSION_COOKIE,
} from "@/lib/auth/admin-session";
import { upsertFallbackCustomer } from "@/lib/fallback/customers-store";

async function createFallbackSignupResponse(
  request: NextRequest,
  params: { fullName: string; email: string; phone: string; password: string }
) {
  const existingAccounts = await getFallbackAccounts(request.cookies);
  const duplicate = existingAccounts.find(
    (acct) => acct.email.toLowerCase() === params.email
  );
  if (duplicate) {
    return NextResponse.json(
      {
        error:
          "An account with this email already exists. Please sign in or use Forgot Password to reset it.",
      },
      { status: 409 }
    );
  }

  const salt = createSalt();
  const passwordHash = await hashFallbackPassword(params.password, salt);
  const userId = `local-user-${crypto.randomUUID()}`;

  upsertFallbackCustomer({
    id: userId,
    email: params.email,
    fullName: params.fullName,
    phone: params.phone,
  });

  const updatedAccounts = [
    {
      id: userId,
      email: params.email,
      fullName: params.fullName,
      phone: params.phone,
      salt,
      passwordHash,
    },
    ...existingAccounts,
  ].slice(0, 5);

  const [sessionToken, accountsToken] = await Promise.all([
    createUserSessionToken({
      id: userId,
      email: params.email,
      fullName: params.fullName,
      phone: params.phone,
    }),
    signDataToken(updatedAccounts),
  ]);

  const response = NextResponse.json({
    success: true,
    email: params.email,
    role: "customer",
    fallbackUser: true,
    redirectUrl: "/account/orders",
  });

  const cookieOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_SESSION_TTL_SECONDS,
  };

  response.cookies.set(USER_SESSION_COOKIE, sessionToken, cookieOptions);
  response.cookies.set(FALLBACK_ACCOUNTS_COOKIE, accountsToken, cookieOptions);
  response.cookies.set(ADMIN_SESSION_COOKIE, "", { path: "/", maxAge: 0 });

  return response;
}

export async function POST(request: NextRequest) {
  let fullName = "";
  let normalizedEmail = "";
  let phoneValue = "";
  let passwordValue = "";

  try {
    const { fullName: rawName, email, phone, password } = await request.json();

    if (!rawName || !email || !password) {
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

    fullName = String(rawName).trim();
    normalizedEmail = String(email).trim().toLowerCase();
    phoneValue = phone ? String(phone).trim() : "";
    passwordValue = String(password);

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

    if (!supabaseUrl || supabaseUrl.includes("placeholder") || !anonKey || !serviceRoleKey) {
      return await createFallbackSignupResponse(request, {
        fullName,
        email: normalizedEmail,
        phone: phoneValue,
        password: passwordValue,
      });
    }

    const fastFetch = createFastSupabaseFetch(4000);
    const adminSupabase = createAdminClient(supabaseUrl, serviceRoleKey, {
      global: { fetch: fastFetch },
    });

    // 1. Check if an account already exists with this email
    const { data: userList, error: listErr } = await adminSupabase.auth.admin.listUsers({
      perPage: 100,
    });
    if (listErr && isSupabaseReachabilityError(listErr)) {
      return await createFallbackSignupResponse(request, {
        fullName,
        email: normalizedEmail,
        phone: phoneValue,
        password: passwordValue,
      });
    }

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
        password: passwordValue,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          phone: phoneValue,
        },
      });

    if (createError && isSupabaseReachabilityError(createError)) {
      return await createFallbackSignupResponse(request, {
        fullName,
        email: normalizedEmail,
        phone: phoneValue,
        password: passwordValue,
      });
    }

    if (createError || !newUserData?.user) {
      return NextResponse.json(
        { error: createError?.message || "Failed to create account." },
        { status: 400 }
      );
    }

    const userId = newUserData.user.id;

    // 3. Upsert user profile into profiles table & fallback directory
    upsertFallbackCustomer({
      id: userId,
      email: normalizedEmail,
      fullName,
      phone: phoneValue,
    });

    await adminSupabase.from("profiles").upsert(
      {
        id: userId,
        full_name: fullName,
        phone: phoneValue,
        role: "customer",
      },
      { onConflict: "id" }
    );

    // 4. Initialize session cookies and sign the user in immediately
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

    const { data: authData } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: passwordValue,
    });

    const response = NextResponse.json({
      success: true,
      email: normalizedEmail,
      session: authData?.session || null,
      redirectUrl: "/account/orders",
    });

    pendingCookies.forEach(({ name, value, options }) => {
      response.cookies.set(name, value, options);
    });
    response.cookies.set(ADMIN_SESSION_COOKIE, "", { path: "/", maxAge: 0 });
    response.cookies.set(USER_SESSION_COOKIE, "", { path: "/", maxAge: 0 });

    return response;
  } catch (err: any) {
    if (fullName && normalizedEmail && passwordValue && isSupabaseReachabilityError(err)) {
      return await createFallbackSignupResponse(request, {
        fullName,
        email: normalizedEmail,
        phone: phoneValue,
        password: passwordValue,
      });
    }
    return NextResponse.json(
      { error: err?.message || "Internal server error during account creation." },
      { status: 500 }
    );
  }
}
