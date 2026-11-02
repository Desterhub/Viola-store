import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Plus, Upload, Search, Edit3, Trash2, Eye, Filter } from "lucide-react";
import { PillButton } from "@/components/common/PillButton";
import { StatusBadge } from "@/components/common/StatusBadge";
import { formatINR } from "@/lib/utils/currency";
import { createClient } from "@/lib/supabase/server";

export default async function AdminProductsPage() {
  const supabase = await createClient();

  let products: any[] = [];

  try {
    const { data } = await supabase
      .from("products")
      .select("*, brand:brands(name), category:categories(name)")
      .order("created_at", { ascending: false });

    if (data && data.length > 0) products = data;
  } catch {
    // Graceful fallback for initial development
  }

  if (products.length === 0) {
    const fs = await import("fs");
    const path = await import("path");
    const demoPath = path.resolve(process.cwd(), "lib", "demo-products.json");
    if (fs.existsSync(demoPath)) {
      const demoList = JSON.parse(fs.readFileSync(demoPath, "utf8"));
      products = demoList.map((p: any) => ({
        ...p,
        brand: { name: p.brand_name },
        category: { name: p.category_name || p.category_slug },
      }));
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-medium text-[#111111]">Products</h1>
          <p className="text-xs text-[#6B7280]">
            Manage, publish, and track audio equipment catalog inventory.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/admin/products/bulk-upload">
            <PillButton
              variant="secondary"
              size="sm"
              icon={<Upload className="w-3.5 h-3.5" strokeWidth={1.5} />}
            >
              Bulk Upload CSV
            </PillButton>
          </Link>
          <Link href="/admin/products/new">
            <PillButton
              variant="primary"
              size="sm"
              icon={<Plus className="w-3.5 h-3.5" strokeWidth={1.5} />}
            >
              Add Product
            </PillButton>
          </Link>
        </div>
      </div>

      {/* Products Table Card */}
      <div className="bg-white rounded-3xl p-6 border border-[#E5E7EB] shadow-subtle space-y-4">
        {/* Table Filters & Search Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-2">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
            <input
              type="text"
              placeholder="Filter products by name, SKU..."
              className="w-full h-10 pl-10 pr-4 bg-[#F3F4F6] rounded-full text-xs text-[#111111] focus:outline-none focus:bg-white focus:border-[#E5E7EB] border border-transparent transition-all"
            />
          </div>

          <div className="flex items-center gap-2 self-end">
            <span className="text-xs text-[#6B7280]">
              Showing {products.length} products
            </span>
          </div>
        </div>

        {/* TanStack Table / Product rows */}
        {products.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-[#6B7280]">
                  <th className="pb-3 pl-2 font-medium">Product</th>
                  <th className="pb-3 font-medium">SKU</th>
                  <th className="pb-3 font-medium">Category</th>
                  <th className="pb-3 font-medium">Brand</th>
                  <th className="pb-3 font-medium">Price</th>
                  <th className="pb-3 font-medium">Stock</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 pr-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6]">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F9FAFB] transition-colors">
                    <td className="py-3.5 pl-2">
                      <div className="flex items-center gap-3">
                        <div className="relative w-10 h-10 rounded-xl bg-[#F3F4F6] overflow-hidden shrink-0 flex items-center justify-center">
                          {p.main_image_url ? (
                            <Image
                              src={p.main_image_url}
                              alt={p.name}
                              fill
                              className="object-contain p-1"
                            />
                          ) : (
                            <span className="text-[10px] text-[#9CA3AF]">IMG</span>
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-[#111111] line-clamp-1">{p.name}</p>
                          {p.is_featured && (
                            <span className="text-[10px] font-medium text-gold">★ Featured</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 font-mono text-[#6B7280]">{p.sku || "—"}</td>
                    <td className="py-3.5 text-[#374151]">{p.category?.name || "—"}</td>
                    <td className="py-3.5 text-[#374151]">{p.brand?.name || "—"}</td>
                    <td className="py-3.5 font-semibold text-[#111111]">
                      {formatINR(p.price_discounted || p.price_mrp)}
                    </td>
                    <td className="py-3.5">
                      <span
                        className={`font-medium ${
                          p.stock_qty <= p.low_stock_threshold
                            ? "text-[#DC2626]"
                            : "text-[#16A34A]"
                        }`}
                      >
                        {p.stock_qty} in stock
                      </span>
                    </td>
                    <td className="py-3.5">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="py-3.5 pr-2 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/product/${p.slug}`}
                          target="_blank"
                          className="p-1.5 text-[#6B7280] hover:text-[#111111] rounded-lg hover:bg-white"
                          title="View on storefront"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                        <Link
                          href={`/admin/products/${p.id}/edit`}
                          className="p-1.5 text-[#6B7280] hover:text-[#111111] rounded-lg hover:bg-white"
                          title="Edit product"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          /* Empty State matching requirement: Store launches empty & ready to insert */
          <div className="py-16 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#F3F4F6] flex items-center justify-center mx-auto text-[#9CA3AF]">
              <Plus className="w-8 h-8 stroke-[1.25]" />
            </div>
            <div>
              <h3 className="text-base font-medium text-[#111111]">No products added yet</h3>
              <p className="text-xs text-[#6B7280] max-w-sm mx-auto mt-1">
                Your store is launching clean and ready to insert. Create your first product or bulk import via CSV.
              </p>
            </div>
            <div className="pt-2">
              <Link href="/admin/products/new">
                <PillButton variant="primary" size="md">
                  Add Your First Product
                </PillButton>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
