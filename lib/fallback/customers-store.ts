import fs from "fs";
import os from "os";
import path from "path";
import type { FallbackAccountRecord } from "@/lib/auth/admin-session";
import type { FallbackOrderRecord } from "@/lib/fallback/orders-store";

export interface FallbackCustomerRecord {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: "customer";
  isBlocked: boolean;
  joinedAt: string;
  lastActivityAt: string;
}

export interface AdminCustomerView {
  id: string;
  name: string;
  email: string;
  phone: string;
  ordersCount: number;
  totalSpent: number;
  joinedAt: string;
  joinedDate: string;
  isBlocked: boolean;
  source: "profile" | "signup" | "order";
  orders: Array<{
    id: string;
    order_number: number;
    total: number;
    status: string;
    placed_at: string;
    shipping_address?: any;
    order_items?: any[];
  }>;
}

const TMP_CUSTOMERS_PATH = path.join(os.tmpdir(), "viola_fallback_customers.json");

declare global {
  // eslint-disable-next-line no-var
  var __violaFallbackCustomers: FallbackCustomerRecord[] | undefined;
}

function readDiskCustomers(): FallbackCustomerRecord[] {
  try {
    if (fs.existsSync(TMP_CUSTOMERS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(TMP_CUSTOMERS_PATH, "utf8"));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore tmp errors
  }
  return [];
}

function writeDiskCustomers(list: FallbackCustomerRecord[]) {
  try {
    fs.writeFileSync(TMP_CUSTOMERS_PATH, JSON.stringify(list.slice(0, 200)), "utf8");
  } catch {
    // Ignore read-only fs errors
  }
}

function getServerCustomersInternal(): FallbackCustomerRecord[] {
  if (!globalThis.__violaFallbackCustomers) {
    globalThis.__violaFallbackCustomers = readDiskCustomers();
  }
  return globalThis.__violaFallbackCustomers;
}

export function upsertFallbackCustomer(input: {
  id?: string | null;
  email?: string | null;
  fullName?: string | null;
  phone?: string | null;
  joinedAt?: string;
  isBlocked?: boolean;
}) {
  const email = (input.email || "").trim().toLowerCase();
  if (!email || email === "harsh@violaaudio.in" || email === "admin@violaaudio.in") {
    return;
  }

  const now = new Date().toISOString();
  const current = [...getServerCustomersInternal(), ...readDiskCustomers()];
  const existingIdx = current.findIndex(
    (c) => c.email.toLowerCase() === email || (input.id && c.id === input.id)
  );

  const existing = existingIdx >= 0 ? current[existingIdx] : null;
  const record: FallbackCustomerRecord = {
    id: input.id || existing?.id || `cust-${email.replace(/[^a-z0-9]/g, "-")}`,
    email,
    fullName:
      (input.fullName || "").trim() ||
      existing?.fullName ||
      email.split("@")[0] ||
      "Customer",
    phone: (input.phone || "").trim() || existing?.phone || "—",
    role: "customer",
    isBlocked: input.isBlocked ?? existing?.isBlocked ?? false,
    joinedAt: existing?.joinedAt || input.joinedAt || now,
    lastActivityAt: now,
  };

  const dedupedMap = new Map<string, FallbackCustomerRecord>();
  dedupedMap.set(email, record);
  for (const item of current) {
    const key = item.email.toLowerCase();
    if (!dedupedMap.has(key)) {
      dedupedMap.set(key, item);
    }
  }

  const next = Array.from(dedupedMap.values()).slice(0, 200);
  globalThis.__violaFallbackCustomers = next;
  writeDiskCustomers(next);
}

export function updateFallbackCustomerBlock(
  idOrEmail: string,
  isBlocked: boolean
): FallbackCustomerRecord | null {
  const target = idOrEmail.trim().toLowerCase();
  const current = getServerCustomersInternal();
  let updated: FallbackCustomerRecord | null = null;

  const next = current.map((c) => {
    if (c.id.toLowerCase() === target || c.email.toLowerCase() === target) {
      updated = { ...c, isBlocked, lastActivityAt: new Date().toISOString() };
      return updated;
    }
    return c;
  });

  if (!updated && target.includes("@")) {
    updated = {
      id: `cust-${target.replace(/[^a-z0-9]/g, "-")}`,
      email: target,
      fullName: target.split("@")[0],
      phone: "—",
      role: "customer",
      isBlocked,
      joinedAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
    };
    next.unshift(updated);
  }

  globalThis.__violaFallbackCustomers = next;
  writeDiskCustomers(next);
  return updated;
}

export function buildMergedCustomersDirectory(params: {
  dbProfiles?: Array<{
    id: string;
    full_name?: string | null;
    phone?: string | null;
    role?: string | null;
    is_blocked?: boolean | null;
    created_at?: string | null;
    email?: string | null;
  }>;
  cookieAccounts?: FallbackAccountRecord[];
  orders?: FallbackOrderRecord[];
  includeFallback?: boolean;
}): AdminCustomerView[] {
  const { dbProfiles = [], cookieAccounts = [], orders = [], includeFallback = true } = params;
  const serverCustomers = includeFallback
    ? [...getServerCustomersInternal(), ...readDiskCustomers()]
    : [];

  const byKey = new Map<string, AdminCustomerView>();

  const ensureEntry = (raw: {
    id: string;
    name?: string | null;
    email?: string | null;
    phone?: string | null;
    joinedAt?: string | null;
    isBlocked?: boolean | null;
    source: "profile" | "signup" | "order";
  }): AdminCustomerView => {
    const cleanEmail = (raw.email || "").trim().toLowerCase();
    const key = cleanEmail || raw.id;
    const existing = byKey.get(key);
    const joinedIso = raw.joinedAt || existing?.joinedAt || new Date().toISOString();
    const formattedDate = new Date(joinedIso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

    if (existing) {
      if ((!existing.name || existing.name === "Customer") && raw.name) {
        existing.name = raw.name;
      }
      if ((existing.phone === "—" || !existing.phone) && raw.phone && raw.phone !== "—") {
        existing.phone = raw.phone;
      }
      if (raw.isBlocked !== undefined && raw.isBlocked !== null) {
        existing.isBlocked = Boolean(raw.isBlocked);
      }
      if (raw.source === "profile") existing.source = "profile";
      return existing;
    }

    const created: AdminCustomerView = {
      id: raw.id,
      name: (raw.name || "").trim() || (cleanEmail ? cleanEmail.split("@")[0] : "Customer"),
      email: cleanEmail || "Customer Account",
      phone: (raw.phone || "").trim() || "—",
      ordersCount: 0,
      totalSpent: 0,
      joinedAt: joinedIso,
      joinedDate: formattedDate,
      isBlocked: Boolean(raw.isBlocked),
      source: raw.source,
      orders: [],
    };
    byKey.set(key, created);
    return created;
  };

  // 1. Supabase profiles (exclude admin/staff accounts)
  for (const p of dbProfiles) {
    if (p.role === "admin" || p.role === "staff") continue;
    ensureEntry({
      id: p.id,
      name: p.full_name,
      email: p.email,
      phone: p.phone,
      joinedAt: p.created_at,
      isBlocked: p.is_blocked,
      source: "profile",
    });
  }

  // 2. Server-recorded fallback customers (signups/logins/orders)
  for (const c of serverCustomers) {
    ensureEntry({
      id: c.id,
      name: c.fullName,
      email: c.email,
      phone: c.phone,
      joinedAt: c.joinedAt,
      isBlocked: c.isBlocked,
      source: "signup",
    });
  }

  // 3. Browser cookie accounts (signups on this browser even across cold serverless containers)
  for (const a of cookieAccounts) {
    ensureEntry({
      id: a.id,
      name: a.fullName,
      email: a.email,
      phone: a.phone,
      source: "signup",
    });
  }

  // 4. Derive/attach every order to its customer entry (even if customer had no profile row)
  for (const order of orders) {
    const email = (order.email || "").trim().toLowerCase();
    const addrName = order.shipping_address?.name;
    const addrPhone = order.shipping_address?.phone || order.phone;
    if (!email && !order.user_id) continue;
    if (email === "harsh@violaaudio.in" || email === "admin@violaaudio.in") continue;

    // Also locate existing entry by user_id if profile lacked email
    let entry: AdminCustomerView | undefined;
    if (email) {
      entry = byKey.get(email);
    }
    if (!entry && order.user_id) {
      entry = Array.from(byKey.values()).find((c) => c.id === order.user_id);
    }
    if (!entry) {
      entry = ensureEntry({
        id: order.user_id || `cust-${email || order.order_number}`,
        name: addrName,
        email,
        phone: addrPhone,
        joinedAt: order.placed_at,
        source: "order",
      });
    } else {
      if (addrName && (!entry.name || entry.name === email.split("@")[0])) {
        entry.name = addrName;
      }
      if (addrPhone && addrPhone !== "—" && (entry.phone === "—" || !entry.phone)) {
        entry.phone = addrPhone;
      }
    }

    const alreadyLinked = entry.orders.some(
      (o) => String(o.id) === String(order.id) || Number(o.order_number) === Number(order.order_number)
    );
    if (!alreadyLinked) {
      entry.orders.push({
        id: order.id,
        order_number: Number(order.order_number),
        total: Number(order.total || 0),
        status: order.status || "new",
        placed_at: order.placed_at,
        shipping_address: order.shipping_address,
        order_items: order.order_items || [],
      });
      entry.ordersCount += 1;
      entry.totalSpent += Number(order.total || 0);
    }
  }

  // Keep each customer's order hierarchy sorted chronologically (newest -> oldest)
  for (const cust of Array.from(byKey.values())) {
    cust.orders.sort((a, b) => {
      const ta = a.placed_at ? new Date(a.placed_at).getTime() : 0;
      const tb = b.placed_at ? new Date(b.placed_at).getTime() : 0;
      return tb - ta;
    });
  }

  return Array.from(byKey.values()).sort((a, b) => {
    if (b.totalSpent !== a.totalSpent) return b.totalSpent - a.totalSpent;
    return new Date(b.joinedAt).getTime() - new Date(a.joinedAt).getTime();
  });
}
