export const ADMIN_SESSION_COOKIE = "viola_admin_session";
export const USER_SESSION_COOKIE = "viola_user_session";
export const FALLBACK_ACCOUNTS_COOKIE = "viola_fallback_accounts";
export const FALLBACK_ORDERS_COOKIE = "viola_fallback_orders";
export const FALLBACK_ADDRESSES_COOKIE = "viola_fallback_addresses";
export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionPayload {
  sub: string;
  username?: string;
  email: string;
  fullName: string;
  phone?: string;
  role: "admin" | "staff" | "customer";
  exp: number;
}

export type AdminSessionPayload = SessionPayload & { role: "admin" };

export interface FallbackAccountRecord {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  salt: string;
  passwordHash: string;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function getSessionSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "viola-audio-admin-session-secret-2026"
  );
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getHmacKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(getSessionSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export function isSupabaseReachabilityError(err: unknown): boolean {
  if (!err) return false;
  const anyErr = err as { name?: unknown; message?: unknown; status?: unknown; code?: unknown };
  const name = String(anyErr.name || "").toLowerCase();
  const msg = String(anyErr.message || "").toLowerCase();
  const code = String(anyErr.code || "").toLowerCase();
  return (
    name.includes("retryablefetch") ||
    name.includes("abort") ||
    anyErr.status === 0 ||
    msg.includes("fetch failed") ||
    msg.includes("aborted") ||
    msg.includes("timeout") ||
    msg.includes("enotfound") ||
    msg.includes("econnrefused") ||
    msg.includes("etimedout") ||
    msg.includes("network") ||
    code.includes("enotfound") ||
    code.includes("econnrefused")
  );
}

export async function signDataToken<T>(payload: T): Promise<string> {
  const dataPart = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await getHmacKey();
  const sigBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(dataPart));
  const sigPart = toBase64Url(new Uint8Array(sigBuffer));
  return `${dataPart}.${sigPart}`;
}

export async function verifyDataToken<T>(token: string | undefined | null): Promise<T | null> {
  if (!token || !token.includes(".")) return null;
  try {
    const [dataPart, sigPart] = token.split(".");
    if (!dataPart || !sigPart) return null;

    const key = await getHmacKey();
    const sigBytes = fromBase64Url(sigPart);
    const sigCopy = new Uint8Array(sigBytes.length);
    sigCopy.set(sigBytes);

    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigCopy.buffer,
      encoder.encode(dataPart)
    );
    if (!valid) return null;

    return JSON.parse(decoder.decode(fromBase64Url(dataPart))) as T;
  } catch {
    return null;
  }
}

export async function hashFallbackPassword(password: string, salt: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    encoder.encode(`${salt}:${password}:${getSessionSecret()}`)
  );
  return toBase64Url(new Uint8Array(digest));
}

export function createSalt(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

export async function createAdminSessionToken(): Promise<string> {
  const payload: AdminSessionPayload = {
    sub: "admin-harsh",
    username: "harsh",
    email: "harsh@violaaudio.in",
    fullName: "Harsh",
    role: "admin",
    exp: Date.now() + ADMIN_SESSION_TTL_SECONDS * 1000,
  };
  return signDataToken(payload);
}

export async function verifyAdminSessionToken(
  token: string | undefined | null
): Promise<AdminSessionPayload | null> {
  const payload = await verifyDataToken<AdminSessionPayload>(token);
  if (!payload?.exp || Date.now() > payload.exp) return null;
  if (payload.role !== "admin") return null;
  return payload;
}

export async function createUserSessionToken(user: {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
}): Promise<string> {
  const payload: SessionPayload = {
    sub: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone || "",
    role: "customer",
    exp: Date.now() + ADMIN_SESSION_TTL_SECONDS * 1000,
  };
  return signDataToken(payload);
}

export async function verifyUserSessionToken(
  token: string | undefined | null
): Promise<SessionPayload | null> {
  const payload = await verifyDataToken<SessionPayload>(token);
  if (!payload?.exp || Date.now() > payload.exp) return null;
  if (!payload.sub || !payload.email) return null;
  return payload;
}

export async function getAnyFallbackSession(cookies: {
  get(name: string): { value: string } | undefined;
}): Promise<SessionPayload | null> {
  const adminToken = cookies.get(ADMIN_SESSION_COOKIE)?.value;
  const adminSession = await verifyAdminSessionToken(adminToken);
  if (adminSession) return adminSession;

  const userToken = cookies.get(USER_SESSION_COOKIE)?.value;
  return verifyUserSessionToken(userToken);
}

export async function getFallbackAccounts(cookies: {
  get(name: string): { value: string } | undefined;
}): Promise<FallbackAccountRecord[]> {
  const raw = cookies.get(FALLBACK_ACCOUNTS_COOKIE)?.value;
  const list = await verifyDataToken<FallbackAccountRecord[]>(raw);
  return Array.isArray(list) ? list : [];
}

export async function getFallbackOrders(cookies: {
  get(name: string): { value: string } | undefined;
}): Promise<any[]> {
  const raw = cookies.get(FALLBACK_ORDERS_COOKIE)?.value;
  const list = await verifyDataToken<any[]>(raw);
  return Array.isArray(list) ? list : [];
}

export async function getFallbackAddresses(cookies: {
  get(name: string): { value: string } | undefined;
}): Promise<any[]> {
  const raw = cookies.get(FALLBACK_ADDRESSES_COOKIE)?.value;
  const list = await verifyDataToken<any[]>(raw);
  return Array.isArray(list) ? list : [];
}
