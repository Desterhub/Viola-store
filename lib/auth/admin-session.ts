export const ADMIN_SESSION_COOKIE = "viola_admin_session";
export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AdminSessionPayload {
  sub: string;
  username: string;
  email: string;
  fullName: string;
  role: "admin";
  exp: number;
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

export async function createAdminSessionToken(): Promise<string> {
  const payload: AdminSessionPayload = {
    sub: "admin-harsh",
    username: "harsh",
    email: "harsh@violaaudio.in",
    fullName: "Harsh",
    role: "admin",
    exp: Date.now() + ADMIN_SESSION_TTL_SECONDS * 1000,
  };

  const dataPart = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await getHmacKey();
  const sigBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(dataPart));
  const sigPart = toBase64Url(new Uint8Array(sigBuffer));
  return `${dataPart}.${sigPart}`;
}

export async function verifyAdminSessionToken(
  token: string | undefined | null
): Promise<AdminSessionPayload | null> {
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

    const payload = JSON.parse(decoder.decode(fromBase64Url(dataPart))) as AdminSessionPayload;
    if (!payload?.exp || Date.now() > payload.exp) return null;
    if (payload.role !== "admin") return null;

    return payload;
  } catch {
    return null;
  }
}
