"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { ArrowLeft, Search, History, RefreshCw } from "lucide-react";
import { toast } from "sonner";

interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  stockQty: number;
  lowStockThreshold: number;
}

export default function AdminInventoryPage() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<"all" | "low" | "out">("all");
  const [search, setSearch] = useState("");
  const [adjustmentLog, setAdjustmentLog] = useState<string[]>([]);

  const loadInventory = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/products", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        const products = Array.isArray(json.products) ? json.products : [];
        setInventory(
          products.map((p: any) => ({
            id: p.id,
            sku: p.sku || `SKU-${String(p.id).slice(0, 8)}`,
            name: p.name,
            category: p.category_name || p.category_slug || "Audio",
            stockQty: Number(p.stock_qty ?? 0),
            lowStockThreshold: Number(p.low_stock_threshold ?? 5),
          }))
        );
      }
    } catch {
      // Keep current list on transient error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const updateStock = async (item: InventoryItem, newQty: number) => {
    if (newQty < 0) return;

    setInventory((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, stockQty: newQty } : i))
    );

    try {
      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: item.id,
          stock_qty: newQty,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to save stock update");
      }

      setAdjustmentLog((prev) => [
        `Adjusted ${item.name} stock to ${newQty} (${new Date().toLocaleTimeString()})`,
        ...prev,
      ]);
      toast.success(`Updated stock for ${item.name}`);
    } catch {
      setInventory((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, stockQty: item.stockQty } : i))
      );
      toast.error(`Could not save stock update for ${item.name}`);
    }
  };

  const filtered = inventory.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.sku.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;

    if (filterType === "low") {
      return item.stockQty > 0 && item.stockQty <= item.lowStockThreshold;
    }
    if (filterType === "out") {
      return item.stockQty === 0;
    }
    return true;
  });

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
            Inventory &amp; Stock ({inventory.length})
          </h1>
        </div>

        <button
          onClick={() => {
            loadInventory();
            toast.success("Inventory refreshed");
          }}
          className="h-9 px-4 bg-white border border-[#EBE5DB] rounded-full text-xs font-medium text-[#181614] hover:bg-[#FAF6F0] inline-flex items-center gap-1.5 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Quick Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setFilterType("all")}
          className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${
            filterType === "all" ? "bg-[#111111] text-white" : "bg-[#F3F4F6] text-[#111111] hover:bg-[#E5E7EB]"
          }`}
        >
          All Items ({inventory.length})
        </button>
        <button
          onClick={() => setFilterType("low")}
          className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${
            filterType === "low" ? "bg-amber-500 text-white" : "bg-amber-50 text-amber-700 hover:bg-amber-100"
          }`}
        >
          Low Stock ({inventory.filter((i) => i.stockQty > 0 && i.stockQty <= i.lowStockThreshold).length})
        </button>
        <button
          onClick={() => setFilterType("out")}
          className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${
            filterType === "out" ? "bg-red-600 text-white" : "bg-red-50 text-red-700 hover:bg-red-100"
          }`}
        >
          Out of Stock ({inventory.filter((i) => i.stockQty === 0).length})
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E5E7EB] p-6 shadow-subtle space-y-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by SKU or model..."
              className="w-full h-10 pl-10 pr-4 bg-[#F3F4F6] rounded-full text-xs text-[#111111] focus:bg-white focus:border-[#E5E7EB] border border-transparent focus:outline-none transition-all"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-[#6B7280]">
                  <th className="pb-3 font-medium">SKU</th>
                  <th className="pb-3 font-medium">Product</th>
                  <th className="pb-3 font-medium">Stock Qty</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium text-right">Quick Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6]">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#6B7280]">
                      Loading inventory...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#6B7280]">
                      No products match your filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map((item) => {
                    const isOut = item.stockQty === 0;
                    const isLow = !isOut && item.stockQty <= item.lowStockThreshold;

                    return (
                      <tr key={item.id} className="hover:bg-[#F9FAFB] transition-colors">
                        <td className="py-3 font-mono text-[11px] text-[#6B7280]">{item.sku}</td>
                        <td className="py-3 font-medium text-[#111111] max-w-[220px] truncate">
                          {item.name}
                        </td>
                        <td className="py-3 font-semibold text-[#111111]">{item.stockQty}</td>
                        <td className="py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                              isOut
                                ? "bg-[#FEE2E2] text-[#B91C1C]"
                                : isLow
                                ? "bg-[#FEF3C7] text-[#92400E]"
                                : "bg-[#DCFCE7] text-[#15803D]"
                            }`}
                          >
                            {isOut ? "Out of Stock" : isLow ? "Low Stock" : "Healthy"}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => updateStock(item, item.stockQty - 1)}
                              className="w-6 h-6 rounded-md bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#111111] font-bold"
                            >
                              -
                            </button>
                            <span className="w-8 text-center font-medium">{item.stockQty}</span>
                            <button
                              onClick={() => updateStock(item, item.stockQty + 1)}
                              className="w-6 h-6 rounded-md bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#111111] font-bold"
                            >
                              +
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Stock Adjustment Log */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-subtle space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111111]">
            <History className="w-4 h-4 text-[#6B7280]" />
            <span>Stock Adjustment Log</span>
          </div>

          <div className="space-y-2.5 max-h-80 overflow-y-auto text-xs text-[#4B5563]">
            {adjustmentLog.length === 0 ? (
              <div className="p-3 bg-[#F3F4F6] rounded-xl text-[11px] text-[#6B7280]">
                Adjust stock quantities using + / - to log updates here.
              </div>
            ) : (
              adjustmentLog.map((log, idx) => (
                <div key={idx} className="p-2.5 bg-[#F3F4F6] rounded-xl text-[11px] leading-relaxed">
                  {log}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
