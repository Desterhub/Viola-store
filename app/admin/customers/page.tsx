"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Search, User, ShieldCheck, ShieldAlert, Users } from "lucide-react";
import { formatINR } from "@/lib/utils/currency";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  ordersCount: number;
  totalSpent: number;
  joinedDate: string;
  isBlocked: boolean;
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const supabase = createClient();

  const fetchCustomers = async () => {
    try {
      const { data: profiles, error } = await supabase
        .from("profiles")
        .select("id, full_name, phone, role, is_blocked, created_at");

      if (profiles) {
        // Fetch orders to calculate customer stats
        const { data: allOrders } = await supabase
          .from("orders")
          .select("user_id, total, email");

        const list: Customer[] = profiles.map((p) => {
          const userOrders = allOrders?.filter((o) => o.user_id === p.id) || [];
          const totalSpent = userOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
          const joined = p.created_at
            ? new Date(p.created_at).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : "Recent";

          return {
            id: p.id,
            name: p.full_name || "Valued Collector",
            email: userOrders[0]?.email || "Customer Account",
            phone: p.phone || "—",
            ordersCount: userOrders.length,
            totalSpent,
            joinedDate: joined,
            isBlocked: !!p.is_blocked,
          };
        });

        setCustomers(list);
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const toggleBlock = async (id: string) => {
    const target = customers.find((c) => c.id === id);
    if (!target) return;

    const newBlockedState = !target.isBlocked;
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ is_blocked: newBlockedState })
        .eq("id", id);

      if (error) throw error;

      setCustomers((prev) =>
        prev.map((c) => (c.id === id ? { ...c, isBlocked: newBlockedState } : c))
      );

      if (newBlockedState) {
        toast.error(`Blocked ${target.name}`);
      } else {
        toast.success(`Unblocked ${target.name}`);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update customer status");
    }
  };

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-[#EBE5DB]">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/dashboard"
            className="p-1.5 rounded-full hover:bg-[#F9F7F3] text-[#736E67] hover:text-[#181614]"
          >
            <ArrowLeft className="w-5 h-5 stroke-[1.5]" />
          </Link>
          <h1 className="text-xl sm:text-2xl font-medium text-[#181614]">
            Customers ({customers.length})
          </h1>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-[#EBE5DB] p-6 shadow-subtle space-y-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers by name or email..."
            className="w-full h-10 pl-10 pr-4 bg-[#F9F7F3] rounded-full text-xs text-[#181614] border border-[#EBE5DB] focus:bg-white focus:border-[#C9A227] focus:outline-none transition-all"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EBE5DB] text-[#736E67]">
                <th className="py-3 px-3 font-medium">Customer</th>
                <th className="py-3 px-3 font-medium">Phone</th>
                <th className="py-3 px-3 font-medium">Orders</th>
                <th className="py-3 px-3 font-medium">Lifetime Spend</th>
                <th className="py-3 px-3 font-medium">Joined</th>
                <th className="py-3 px-3 font-medium">Status</th>
                <th className="py-3 px-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F9F7F3]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#736E67]">
                    Loading customer directory...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#736E67]">
                    <Users className="w-8 h-8 mx-auto text-[#9CA3AF] mb-2" />
                    No registered customers found.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F9F7F3] transition-colors">
                    <td className="py-3.5 px-3">
                      <div className="font-medium text-[#181614]">{c.name}</div>
                      <div className="text-[11px] text-[#9CA3AF]">{c.email}</div>
                    </td>
                    <td className="py-3.5 px-3 text-[#736E67]">{c.phone}</td>
                    <td className="py-3.5 px-3 font-medium text-[#181614]">{c.ordersCount}</td>
                    <td className="py-3.5 px-3 font-semibold text-[#181614]">
                      {formatINR(c.totalSpent)}
                    </td>
                    <td className="py-3.5 px-3 text-[#736E67]">{c.joinedDate}</td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                          c.isBlocked
                            ? "bg-[#FEE2E2] text-[#B91C1C]"
                            : "bg-[#DCFCE7] text-[#15803D]"
                        }`}
                      >
                        {c.isBlocked ? "Blocked" : "Active"}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <button
                        onClick={() => toggleBlock(c.id)}
                        className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors ${
                          c.isBlocked
                            ? "border border-[#16A34A] text-[#16A34A] hover:bg-green-50"
                            : "border border-red-300 text-red-600 hover:bg-red-50"
                        }`}
                      >
                        {c.isBlocked ? "Unblock" : "Block"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
