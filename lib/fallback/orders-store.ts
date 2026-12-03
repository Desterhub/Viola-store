import fs from "fs";
import os from "os";
import path from "path";

export interface FallbackOrderItem {
  id: string;
  name_snapshot: string;
  sku_snapshot?: string;
  unit_price: number;
  qty: number;
  image_snapshot?: string;
  variant_label?: string | null;
}

export interface FallbackOrderRecord {
  id: string;
  user_id?: string | null;
  email: string;
  phone: string;
  status: string;
  subtotal: number;
  shipping_fee: number;
  discount: number;
  tax: number;
  total: number;
  payment_method: string;
  payment_status: string;
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  shipping_address: any;
  tracking_number?: string | null;
  courier?: string | null;
  order_number: number;
  placed_at: string;
  order_items: FallbackOrderItem[];
}

const TMP_ORDERS_PATH = path.join(os.tmpdir(), "viola_fallback_orders.json");

declare global {
  // eslint-disable-next-line no-var
  var __violaFallbackOrders: FallbackOrderRecord[] | undefined;
}

function readDiskOrders(): FallbackOrderRecord[] {
  try {
    if (fs.existsSync(TMP_ORDERS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(TMP_ORDERS_PATH, "utf8"));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore tmp read issues
  }
  return [];
}

function writeDiskOrders(orders: FallbackOrderRecord[]) {
  try {
    fs.writeFileSync(TMP_ORDERS_PATH, JSON.stringify(orders.slice(0, 100)), "utf8");
  } catch {
    // Ignore read-only fs if any
  }
}

function getServerOrdersInternal(): FallbackOrderRecord[] {
  if (!globalThis.__violaFallbackOrders) {
    globalThis.__violaFallbackOrders = readDiskOrders();
  }
  return globalThis.__violaFallbackOrders;
}

export function mergeOrdersDeduplicated(
  ...lists: Array<FallbackOrderRecord[] | undefined | null>
): FallbackOrderRecord[] {
  const byId = new Map<string, FallbackOrderRecord>();
  const seenOrderNums = new Set<number>();

  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const order of list) {
      if (!order) continue;
      const idKey = String(order.id || order.order_number || "");
      const num = Number(order.order_number);
      if (!idKey || byId.has(idKey) || (num && seenOrderNums.has(num))) continue;
      byId.set(idKey, order);
      if (num) seenOrderNums.add(num);
    }
  }

  return Array.from(byId.values()).sort((a, b) => {
    const ta = a.placed_at ? new Date(a.placed_at).getTime() : 0;
    const tb = b.placed_at ? new Date(b.placed_at).getTime() : 0;
    return tb - ta;
  });
}

export function saveFallbackOrder(order: FallbackOrderRecord): FallbackOrderRecord[] {
  const current = getServerOrdersInternal();
  const next = mergeOrdersDeduplicated([order], current).slice(0, 100);
  globalThis.__violaFallbackOrders = next;
  writeDiskOrders(next);
  return next;
}

export function getFallbackOrdersList(
  cookieOrders?: FallbackOrderRecord[] | null
): FallbackOrderRecord[] {
  const diskOrders = readDiskOrders();
  const memOrders = getServerOrdersInternal();
  const merged = mergeOrdersDeduplicated(memOrders, diskOrders, cookieOrders);
  globalThis.__violaFallbackOrders = merged;
  return merged;
}

export function updateFallbackOrder(
  orderIdOrNum: string,
  patch: Partial<FallbackOrderRecord>
): FallbackOrderRecord | null {
  const list = getFallbackOrdersList();
  const numCandidate = parseInt(String(orderIdOrNum).replace(/\D/g, ""), 10);
  let updated: FallbackOrderRecord | null = null;

  const next = list.map((o) => {
    const matches =
      String(o.id) === String(orderIdOrNum) ||
      (numCandidate && Number(o.order_number) === numCandidate);
    if (!matches) return o;
    updated = { ...o, ...patch };
    return updated;
  });

  if (updated) {
    globalThis.__violaFallbackOrders = next;
    writeDiskOrders(next);
  }
  return updated;
}

export function deleteFallbackOrder(orderIdOrNum: string): boolean {
  const list = getFallbackOrdersList();
  const numCandidate = parseInt(String(orderIdOrNum).replace(/\D/g, ""), 10);
  const next = list.filter((o) => {
    const matches =
      String(o.id) === String(orderIdOrNum) ||
      (numCandidate && Number(o.order_number) === numCandidate);
    return !matches;
  });

  if (next.length !== list.length) {
    globalThis.__violaFallbackOrders = next;
    writeDiskOrders(next);
    return true;
  }
  return false;
}

export function findFallbackOrderByIdOrNumber(
  orderIdOrNum: string,
  cookieOrders?: FallbackOrderRecord[] | null
): FallbackOrderRecord | null {
  const list = getFallbackOrdersList(cookieOrders);
  const numCandidate = parseInt(String(orderIdOrNum).replace(/\D/g, ""), 10);
  return (
    list.find(
      (o) =>
        String(o.id) === String(orderIdOrNum) ||
        (numCandidate && Number(o.order_number) === numCandidate)
    ) || null
  );
}
