"use client";

import { create } from "zustand";

export interface SyncedOrder {
  id: string;
  user_id?: string | null;
  email: string;
  phone?: string;
  status: string;
  subtotal?: number;
  shipping_fee?: number;
  discount?: number;
  tax?: number;
  total: number;
  payment_method?: string;
  payment_status?: string;
  shipping_address?: any;
  tracking_number?: string | null;
  courier?: string | null;
  order_number: number;
  placed_at: string;
  order_items?: any[];
}

export interface SyncedCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  ordersCount: number;
  totalSpent: number;
  joinedAt: string;
  joinedDate: string;
  isBlocked: boolean;
  orders?: Array<{
    id: string;
    order_number: number;
    total: number;
    status: string;
    placed_at: string;
    shipping_address?: any;
    order_items?: any[];
  }>;
}

interface AdminStoreState {
  orders: SyncedOrder[];
  customers: SyncedCustomer[];
  lowStockCount: number;
  dbConnected: boolean | null;
  dbStatus: string | null;
  hasHydratedOrders: boolean;
  hasHydratedCustomers: boolean;
  lastSyncedAt: number;
  recordPlacedOrder: (order: SyncedOrder) => void;
  recordCustomerSignup: (customer: {
    id?: string;
    email: string;
    name: string;
    phone?: string;
  }) => void;
  patchOrderLocal: (orderId: string, patch: Partial<SyncedOrder>) => void;
  removeOrderLocal: (orderId: string) => void;
  patchCustomerLocal: (customerId: string, patch: Partial<SyncedCustomer>) => void;
  syncFromServer: (force?: boolean) => Promise<void>;
}

function mergeOrders(serverOrders: SyncedOrder[], localOrders: SyncedOrder[]): SyncedOrder[] {
  const byKey = new Map<string, SyncedOrder>();
  const seenNums = new Set<number>();

  for (const o of [...serverOrders, ...localOrders]) {
    if (!o) continue;
    const idKey = String(o.id || o.order_number || "");
    const num = Number(o.order_number);
    if (!idKey || byKey.has(idKey) || (num && seenNums.has(num))) continue;
    byKey.set(idKey, o);
    if (num) seenNums.add(num);
  }

  return Array.from(byKey.values()).sort((a, b) => {
    const ta = a.placed_at ? new Date(a.placed_at).getTime() : 0;
    const tb = b.placed_at ? new Date(b.placed_at).getTime() : 0;
    return tb - ta;
  });
}

function mergeCustomers(
  serverCustomers: SyncedCustomer[],
  localCustomers: SyncedCustomer[],
  orders: SyncedOrder[]
): SyncedCustomer[] {
  const byEmail = new Map<string, SyncedCustomer>();

  const upsertBase = (c: Partial<SyncedCustomer> & { email: string; id: string }) => {
    const email = (c.email || "").trim().toLowerCase();
    if (!email || email === "harsh@violaaudio.in" || email === "admin@violaaudio.in") return;
    const existing = byEmail.get(email);
    const joinedIso = c.joinedAt || existing?.joinedAt || new Date().toISOString();
    const joinedDate =
      c.joinedDate ||
      existing?.joinedDate ||
      new Date(joinedIso).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });

    byEmail.set(email, {
      id: c.id || existing?.id || `cust-${email}`,
      name: c.name || existing?.name || email.split("@")[0] || "Customer",
      email,
      phone: c.phone && c.phone !== "—" ? c.phone : existing?.phone || "—",
      ordersCount: 0,
      totalSpent: 0,
      joinedAt: joinedIso,
      joinedDate,
      isBlocked: c.isBlocked ?? existing?.isBlocked ?? false,
      orders: [],
    });
  };

  for (const c of [...serverCustomers, ...localCustomers]) {
    if (c?.email) upsertBase(c);
  }

  for (const ord of orders) {
    const email = (ord.email || "").trim().toLowerCase();
    if (!email || email === "harsh@violaaudio.in" || email === "admin@violaaudio.in") continue;
    if (!byEmail.has(email)) {
      upsertBase({
        id: ord.user_id || `cust-${email}`,
        email,
        name: ord.shipping_address?.name || email.split("@")[0],
        phone: ord.shipping_address?.phone || ord.phone || "—",
        joinedAt: ord.placed_at,
      });
    }
    const cust = byEmail.get(email)!;
    if (ord.shipping_address?.name && (!cust.name || cust.name === email.split("@")[0])) {
      cust.name = ord.shipping_address.name;
    }
    if (
      (cust.phone === "—" || !cust.phone) &&
      (ord.shipping_address?.phone || ord.phone)
    ) {
      cust.phone = ord.shipping_address?.phone || ord.phone || "—";
    }
    cust.orders = cust.orders || [];
    if (!cust.orders.some((o) => Number(o.order_number) === Number(ord.order_number))) {
      cust.orders.push({
        id: ord.id,
        order_number: Number(ord.order_number),
        total: Number(ord.total || 0),
        status: ord.status || "new",
        placed_at: ord.placed_at,
        shipping_address: ord.shipping_address,
        order_items: ord.order_items || [],
      });
      cust.ordersCount += 1;
      cust.totalSpent += Number(ord.total || 0);
    }
  }

  return Array.from(byEmail.values())
    .map((cust) => ({
      ...cust,
      orders: (cust.orders || []).sort((a, b) => {
        const ta = a.placed_at ? new Date(a.placed_at).getTime() : 0;
        const tb = b.placed_at ? new Date(b.placed_at).getTime() : 0;
        return tb - ta;
      }),
    }))
    .sort((a, b) => b.totalSpent - a.totalSpent);
}

// Clear any legacy per-browser cache so all browsers stay strictly aligned to the server truth.
if (typeof window !== "undefined") {
  try {
    window.localStorage.removeItem("viola-admin-live-cache");
  } catch {
    // Ignore storage access errors
  }
}

let inflightSync: Promise<void> | null = null;

export const useAdminStore = create<AdminStoreState>()((set, get) => ({
  orders: [],
  customers: [],
  lowStockCount: 0,
  dbConnected: null,
  dbStatus: null,
  hasHydratedOrders: false,
  hasHydratedCustomers: false,
  lastSyncedAt: 0,

  recordPlacedOrder: (order) => {
    set((state) => {
      const nextOrders = mergeOrders([order], state.orders);
      const nextCustomers = mergeCustomers([], state.customers, nextOrders);
      return {
        orders: nextOrders,
        customers: nextCustomers,
        hasHydratedOrders: true,
        hasHydratedCustomers: true,
      };
    });
  },

  recordCustomerSignup: ({ id, email, name, phone }) => {
    const cleanEmail = (email || "").trim().toLowerCase();
    if (!cleanEmail) return;
    const now = new Date().toISOString();
    const newCust: SyncedCustomer = {
      id: id || `cust-${cleanEmail}`,
      name: name || cleanEmail.split("@")[0],
      email: cleanEmail,
      phone: phone || "—",
      ordersCount: 0,
      totalSpent: 0,
      joinedAt: now,
      joinedDate: new Date(now).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      isBlocked: false,
      orders: [],
    };
    set((state) => ({
      customers: mergeCustomers([newCust], state.customers, state.orders),
      hasHydratedCustomers: true,
    }));
  },

  patchOrderLocal: (orderId, patch) => {
    set((state) => ({
      orders: state.orders.map((o) => (o.id === orderId ? { ...o, ...patch } : o)),
    }));
  },

  removeOrderLocal: (orderId) => {
    set((state) => {
      const nextOrders = state.orders.filter(
        (o) => String(o.id) !== String(orderId) && String(o.order_number) !== String(orderId)
      );
      const nextCustomers = mergeCustomers(state.customers, [], nextOrders);
      return {
        orders: nextOrders,
        customers: nextCustomers,
      };
    });
  },

  patchCustomerLocal: (customerId, patch) => {
    set((state) => ({
      customers: state.customers.map((c) =>
        c.id === customerId ? { ...c, ...patch } : c
      ),
    }));
  },

  syncFromServer: async (force = false) => {
    const state = get();
    if (!force && Date.now() - state.lastSyncedAt < 5000 && state.hasHydratedOrders) {
      return;
    }
    if (inflightSync) return inflightSync;

    inflightSync = (async () => {
      try {
        const res = await fetch("/api/admin/sync", { cache: "no-store" });
        if (!res.ok) return;

        const json = await res.json().catch(() => null);
        if (!json) return;

        const serverOrders = Array.isArray(json.orders) ? (json.orders as SyncedOrder[]) : [];
        const serverCustomers = Array.isArray(json.customers)
          ? (json.customers as SyncedCustomer[])
          : [];
        const lowStockCount =
          typeof json.lowStockCount === "number" ? json.lowStockCount : get().lowStockCount;

        // Replace with canonical server state so every browser displays identical data
        set({
          orders: mergeOrders(serverOrders, []),
          customers: mergeCustomers(serverCustomers, [], serverOrders),
          lowStockCount,
          dbConnected: typeof json.dbConnected === "boolean" ? json.dbConnected : null,
          dbStatus: typeof json.dbStatus === "string" ? json.dbStatus : null,
          hasHydratedOrders: true,
          hasHydratedCustomers: true,
          lastSyncedAt: Date.now(),
        });
      } catch {
        // Keep current in-memory view on transient network glitch
      } finally {
        inflightSync = null;
      }
    })();

    return inflightSync;
  },
}));
