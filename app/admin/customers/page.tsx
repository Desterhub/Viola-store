"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, User, ShieldCheck, ShieldAlert, Mail } from "lucide-react";
import { formatINR } from "@/lib/utils/currency";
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

const INITIAL_CUSTOMERS: Customer[] = [
  {
    id: "cust-1",
    name: "Rahul Mehta",
    email: "rahul.mehta@example.com",
    phone: "+91 98765 43210",
    ordersCount: 3,
    totalSpent: 314000,
    joinedDate: "15 Jan 2024",
    isBlocked: false,
  },
  {
    id: "cust-2",
    name: "Priya Shah",
    email: "priya.shah@example.com",
    phone: "+91 98221 00192",
    ordersCount: 1,
    totalSpent: 62000,
    joinedDate: "02 Mar 2024",
    isBlocked: false,
  },
  {
    id: "cust-3",
    name: "Arjun Desai",
    email: "arjun.desai@example.com",
    phone: "+91 97110 54321",
    ordersCount: 2,
    totalSpent: 185000,
    joinedDate: "20 May 2024",
    isBlocked: false,
  },
  {
    id: "cust-4",
    name: "Neha Kapoor",
    email: "neha.k@example.com",
    phone: "+91 99000 12345",
    ordersCount: 1,
    totalSpent: 28000,
    joinedDate: "10 Jun 2024",
    isBlocked: false,
  },
];

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [search, setSearch] = useState("");

  const toggleBlock = (id: string) => {
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, isBlocked: !c.isBlocked } : c
      )
    );
    const target = customers.find((c) => c.id === id);
    if (target?.isBlocked) {
      toast.success(`Unblocked ${target.name}`);
    } else {
      toast.error(`Blocked ${target?.name}`);
    }
  };

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-[#E5E7EB]">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/dashboard"
            className="p-1.5 rounded-full hover:bg-[#F3F4F6] text-[#6B7280] hover:text-[#111111]"
          >
            <ArrowLeft className="w-5 h-5 stroke-[1.5]" />
          </Link>
          <h1 className="text-xl sm:text-2xl font-medium text-[#111111]">
            Customers ({customers.length})
          </h1>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 shadow-subtle space-y-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers by name or email..."
            className="w-full h-10 pl-10 pr-4 bg-[#F3F4F6] rounded-full text-xs text-[#111111] focus:bg-white focus:border-[#E5E7EB] border border-transparent focus:outline-none transition-all"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E7EB] text-[#6B7280]">
                <th className="pb-3 font-medium">Customer</th>
                <th className="pb-3 font-medium">Phone</th>
                <th className="pb-3 font-medium">Orders</th>
                <th className="pb-3 font-medium">Lifetime Spend</th>
                <th className="pb-3 font-medium">Joined</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6]">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-[#F9FAFB] transition-colors">
                  <td className="py-3.5">
                    <div className="font-medium text-[#111111]">{c.name}</div>
                    <div className="text-[11px] text-[#9CA3AF]">{c.email}</div>
                  </td>
                  <td className="py-3.5 text-[#4B5563]">{c.phone}</td>
                  <td className="py-3.5 font-medium text-[#111111]">{c.ordersCount}</td>
                  <td className="py-3.5 font-semibold text-[#111111]">
                    {formatINR(c.totalSpent)}
                  </td>
                  <td className="py-3.5 text-[#6B7280]">{c.joinedDate}</td>
                  <td className="py-3.5">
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
                  <td className="py-3.5 text-right">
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
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
