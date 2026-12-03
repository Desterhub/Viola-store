import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getFallbackAccounts, getFallbackOrders } from "@/lib/auth/admin-session";
import {
  getFallbackOrdersList,
  mergeOrdersDeduplicated,
  type FallbackOrderRecord,
} from "@/lib/fallback/orders-store";
import {
  buildMergedCustomersDirectory,
  updateFallbackCustomerBlock,
} from "@/lib/fallback/customers-store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const [cookieAccounts, cookieOrders] = await Promise.all([
      getFallbackAccounts(req.cookies),
      getFallbackOrders(req.cookies),
    ]);

    const fallbackOrders = getFallbackOrdersList(cookieOrders as FallbackOrderRecord[]);
    let dbProfiles: any[] = [];
    let dbOrders: FallbackOrderRecord[] = [];

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    if (supabaseUrl && !supabaseUrl.includes("placeholder")) {
      try {
        const adminClient = createAdminClient();
        const queryPromise = Promise.all([
          adminClient
            .from("profiles")
            .select("id, full_name, phone, role, is_blocked, created_at"),
          adminClient
            .from("orders")
            .select("id, user_id, email, phone, status, total, order_number, placed_at, shipping_address")
            .order("placed_at", { ascending: false }),
          adminClient.auth.admin.listUsers({ page: 1, perPage: 200 }),
        ]);

        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Admin customers fetch timeout")), 900)
        );

        const [profilesRes, ordersRes, usersRes] = await Promise.race([
          queryPromise,
          timeoutPromise,
        ]);

        const emailById = new Map<string, string>();
        for (const u of usersRes?.data?.users || []) {
          if (u.id && u.email) emailById.set(u.id, u.email);
        }

        if (Array.isArray(profilesRes.data)) {
          dbProfiles = profilesRes.data.map((p: any) => ({
            ...p,
            email: emailById.get(p.id) || null,
          }));
        }
        if (Array.isArray(ordersRes.data)) {
          dbOrders = ordersRes.data as FallbackOrderRecord[];
        }
      } catch {
        // Fallback smoothly
      }
    }

    const mergedOrders = mergeOrdersDeduplicated(dbOrders, fallbackOrders);
    const customers = buildMergedCustomersDirectory({
      dbProfiles,
      cookieAccounts,
      orders: mergedOrders,
    });

    return NextResponse.json({ customers });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to load customers" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { customerId, email, isBlocked } = await req.json();
    if (!customerId && !email) {
      return NextResponse.json({ error: "Missing customer identifier" }, { status: 400 });
    }

    const updatedFallback = updateFallbackCustomerBlock(
      String(email || customerId),
      Boolean(isBlocked)
    );

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (supabaseUrl && !supabaseUrl.includes("placeholder") && customerId && uuidRegex.test(customerId)) {
      try {
        const adminClient = createAdminClient();
        await adminClient
          .from("profiles")
          .update({ is_blocked: Boolean(isBlocked) })
          .eq("id", customerId);
      } catch {
        // Fallback already updated
      }
    }

    return NextResponse.json({ success: true, customer: updatedFallback });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to update customer status" },
      { status: 500 }
    );
  }
}
