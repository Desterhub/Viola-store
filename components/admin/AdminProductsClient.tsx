"use client";

import React, { useState, useMemo, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Plus,
  Upload,
  Search,
  Edit3,
  Eye,
  Trash2,
  X,
  Image as ImageIcon,
  IndianRupee,
  Save,
  UploadCloud,
} from "lucide-react";
import { PillButton } from "@/components/common/PillButton";
import { StatusBadge } from "@/components/common/StatusBadge";
import { formatINR } from "@/lib/utils/currency";
import { NAVIGATION_CATEGORIES } from "@/lib/constants/navigation";
import { toast } from "sonner";

export interface AdminProductRow {
  id: string;
  name: string;
  slug: string;
  sku?: string;
  category_slug?: string;
  category_name?: string;
  brand_name?: string;
  price_mrp: number;
  price_discounted?: number | null;
  stock_qty: number;
  low_stock_threshold?: number;
  status: string;
  is_featured?: boolean;
  main_image_url?: string | null;
}

export function AdminProductsClient({
  initialProducts,
}: {
  initialProducts: AdminProductRow[];
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [products, setProducts] = useState<AdminProductRow[]>(initialProducts);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");

  // Quick Price & Photo Modal state
  const [editingProduct, setEditingProduct] = useState<AdminProductRow | null>(null);
  const [quickMrp, setQuickMrp] = useState("");
  const [quickDiscounted, setQuickDiscounted] = useState("");
  const [quickStock, setQuickStock] = useState("");
  const [quickImageUrl, setQuickImageUrl] = useState("");
  const [quickFeatured, setQuickFeatured] = useState(false);
  const [quickSaving, setQuickSaving] = useState(false);

  const openQuickEdit = (p: AdminProductRow) => {
    setEditingProduct(p);
    setQuickMrp(String(p.price_mrp || ""));
    setQuickDiscounted(p.price_discounted ? String(p.price_discounted) : "");
    setQuickStock(String(p.stock_qty ?? 10));
    setQuickImageUrl(p.main_image_url || "");
    setQuickFeatured(Boolean(p.is_featured));
  };

  const handleQuickImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image exceeds 5MB limit");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      if (result) {
        setQuickImageUrl(result);
        toast.success("New photo loaded — click Save Changes to apply");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveQuickEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    const mrpVal = Number(quickMrp);
    const discVal = quickDiscounted ? Number(quickDiscounted) : null;
    if (!mrpVal || mrpVal <= 0) {
      toast.error("Please enter a valid MRP price");
      return;
    }
    if (discVal !== null && discVal >= mrpVal) {
      toast.error("Offer price must be strictly less than MRP");
      return;
    }

    setQuickSaving(true);
    try {
      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingProduct.id,
          slug: editingProduct.slug,
          price_mrp: mrpVal,
          price_discounted: discVal,
          stock_qty: parseInt(quickStock, 10) || 0,
          main_image_url: quickImageUrl.trim() || editingProduct.main_image_url,
          gallery_urls: quickImageUrl.trim() ? [quickImageUrl.trim()] : undefined,
          is_featured: quickFeatured,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || "Failed to update product");
      }

      setProducts((prev) =>
        prev.map((item) =>
          item.id === editingProduct.id
            ? {
                ...item,
                price_mrp: mrpVal,
                price_discounted: discVal,
                stock_qty: parseInt(quickStock, 10) || 0,
                main_image_url: quickImageUrl.trim() || item.main_image_url,
                is_featured: quickFeatured,
              }
            : item
        )
      );

      toast.success(`Updated price & photo for "${editingProduct.name}"`);
      setEditingProduct(null);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Update failed");
    } finally {
      setQuickSaving(false);
    }
  };

  const handleDelete = async (p: AdminProductRow) => {
    if (!confirm(`Remove "${p.name}" from store catalog?`)) return;
    try {
      const res = await fetch(`/api/admin/products?id=${encodeURIComponent(p.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to remove product");
      setProducts((prev) => prev.filter((item) => item.id !== p.id));
      toast.success(`Removed "${p.name}"`);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Delete failed");
    }
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (activeCategory !== "all") {
        if ((p.category_slug || "").toLowerCase() !== activeCategory) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          (p.sku || "").toLowerCase().includes(q) ||
          (p.brand_name || "").toLowerCase().includes(q) ||
          (p.category_name || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, activeCategory, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-medium text-[#111111]">Products Catalog</h1>
          <p className="text-xs text-[#6B7280]">
            Change any product&apos;s price, offer price, photo, stock, or full technical specs anytime.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/products/bulk-upload"
            className="h-9 px-4 bg-white text-[#111111] border border-[#111111] hover:bg-[#F9FAFB] rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all"
          >
            <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Bulk Upload CSV</span>
          </Link>
          <Link
            href="/admin/products/new"
            className="h-9 px-4 bg-[#111111] text-white hover:bg-[#222222] rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Add Product</span>
          </Link>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          onClick={() => setActiveCategory("all")}
          className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
            activeCategory === "all"
              ? "bg-[#111111] text-white"
              : "bg-white border border-[#E5E7EB] text-[#4B5563] hover:bg-[#F3F4F6]"
          }`}
        >
          All ({products.length})
        </button>
        {NAVIGATION_CATEGORIES.map((cat) => {
          const count = products.filter(
            (p) => (p.category_slug || "").toLowerCase() === cat.slug
          ).length;
          return (
            <button
              key={cat.slug}
              onClick={() => setActiveCategory(cat.slug)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                activeCategory === cat.slug
                  ? "bg-[#111111] text-white"
                  : "bg-white border border-[#E5E7EB] text-[#4B5563] hover:bg-[#F3F4F6]"
              }`}
            >
              {cat.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Products Table Card */}
      <div className="bg-white rounded-3xl p-6 border border-[#E5E7EB] shadow-subtle space-y-4">
        {/* Search Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-2">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by product name, brand, or SKU..."
              className="w-full h-10 pl-10 pr-4 bg-[#F3F4F6] rounded-full text-xs text-[#111111] focus:outline-none focus:bg-white focus:border-[#E5E7EB] border border-transparent transition-all"
            />
          </div>

          <div className="text-xs text-[#6B7280]">
            Showing {filteredProducts.length} of {products.length} products
          </div>
        </div>

        {/* Table */}
        {filteredProducts.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-[#6B7280]">
                  <th className="pb-3 pl-2 font-medium">Product</th>
                  <th className="pb-3 font-medium">SKU</th>
                  <th className="pb-3 font-medium">Category</th>
                  <th className="pb-3 font-medium">Brand</th>
                  <th className="pb-3 font-medium">Price (MRP / Offer)</th>
                  <th className="pb-3 font-medium">Stock</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 pr-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6]">
                {filteredProducts.map((p) => {
                  const effective = p.price_discounted || p.price_mrp;
                  const threshold = p.low_stock_threshold ?? 5;
                  return (
                    <tr key={p.id} className="hover:bg-[#F9FAFB] transition-colors">
                      <td className="py-3.5 pl-2">
                        <div className="flex items-center gap-3">
                          <div className="relative w-11 h-11 rounded-xl bg-[#F3F4F6] overflow-hidden shrink-0 flex items-center justify-center">
                            {p.main_image_url ? (
                              <Image
                                src={p.main_image_url}
                                alt={p.name}
                                fill
                                unoptimized={
                                  p.main_image_url.startsWith("data:") ||
                                  p.main_image_url.startsWith("http")
                                }
                                className="object-contain p-1"
                              />
                            ) : (
                              <span className="text-[10px] text-[#9CA3AF]">IMG</span>
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-[#111111] line-clamp-1 max-w-[230px]">
                              {p.name}
                            </p>
                            {p.is_featured && (
                              <span className="text-[10px] font-medium text-gold">
                                ★ Featured
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 font-mono text-[#6B7280]">{p.sku || "—"}</td>
                      <td className="py-3.5 text-[#374151]">
                        {p.category_name || p.category_slug || "—"}
                      </td>
                      <td className="py-3.5 text-[#374151]">{p.brand_name || "—"}</td>
                      <td className="py-3.5">
                        <div className="font-semibold text-[#111111]">
                          {formatINR(effective)}
                        </div>
                        {p.price_discounted && p.price_discounted < p.price_mrp && (
                          <div className="text-[10px] text-[#9CA3AF] line-through">
                            MRP {formatINR(p.price_mrp)}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5">
                        <span
                          className={`font-medium ${
                            p.stock_qty <= threshold ? "text-[#DC2626]" : "text-[#16A34A]"
                          }`}
                        >
                          {p.stock_qty} in stock
                        </span>
                      </td>
                      <td className="py-3.5">
                        <StatusBadge status={p.status || "published"} />
                      </td>
                      <td className="py-3.5 pr-2 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openQuickEdit(p)}
                            className="px-2.5 py-1 bg-[#F3F4F6] hover:bg-[#111111] hover:text-white text-[#111111] rounded-full text-[11px] font-medium transition-colors inline-flex items-center gap-1 cursor-pointer"
                            title="Quickly update Price, Offer or Photo"
                          >
                            <IndianRupee className="w-3 h-3" />
                            <span>Price / Photo</span>
                          </button>

                          <Link
                            href={`/product/${p.slug}`}
                            className="p-1.5 text-[#6B7280] hover:text-[#111111] rounded-lg hover:bg-white"
                            title="View on storefront"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </Link>

                          <Link
                            href={`/admin/products/${p.id}/edit`}
                            className="p-1.5 text-[#6B7280] hover:text-[#111111] rounded-lg hover:bg-white"
                            title="Full Product Edit"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => handleDelete(p)}
                            className="p-1.5 text-[#9CA3AF] hover:text-[#DC2626] rounded-lg hover:bg-[#FEE2E2]/40 transition-colors cursor-pointer"
                            title="Remove product"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-16 text-center space-y-3">
            <p className="text-sm font-medium text-[#111111]">No matching products found</p>
            <button
              onClick={() => {
                setSearchQuery("");
                setActiveCategory("all");
              }}
              className="text-xs underline text-[#6B7280] hover:text-[#111111]"
            >
              Reset filters
            </button>
          </div>
        )}
      </div>

      {/* Quick Edit Price & Photo Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-5 shadow-2xl border border-[#E5E7EB]">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E5E7EB]">
              <div>
                <h3 className="text-sm font-semibold text-[#111111]">
                  Quick Edit Price &amp; Photo
                </h3>
                <p className="text-[11px] text-[#6B7280] line-clamp-1">
                  {editingProduct.brand_name} — {editingProduct.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1.5 rounded-full text-[#6B7280] hover:text-[#111111] hover:bg-[#F3F4F6]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveQuickEdit} className="space-y-4 text-xs">
              {/* Photo Preview + Upload / Paste URL */}
              <div className="space-y-2">
                <label className="block font-medium text-[#111111]">Product Photo</label>
                <div className="flex items-center gap-4">
                  <div className="relative w-20 h-20 rounded-2xl bg-[#F3F4F6] border border-[#E5E7EB] overflow-hidden shrink-0">
                    {quickImageUrl ? (
                      <Image
                        src={quickImageUrl}
                        alt={editingProduct.name}
                        fill
                        unoptimized={
                          quickImageUrl.startsWith("data:") ||
                          quickImageUrl.startsWith("http")
                        }
                        className="object-contain p-1.5"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#9CA3AF]">
                        <ImageIcon className="w-6 h-6" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full h-9 px-3 bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#111111] rounded-xl font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <UploadCloud className="w-3.5 h-3.5" />
                      <span>Upload New Photo</span>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleQuickImageUpload}
                      className="hidden"
                    />
                    <input
                      type="text"
                      value={quickImageUrl}
                      onChange={(e) => setQuickImageUrl(e.target.value)}
                      placeholder="Or paste photo URL (https://... or /images/...)"
                      className="w-full h-9 px-3 bg-white border border-[#E5E7EB] rounded-xl text-[11px] text-[#111111] focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                </div>
              </div>

              {/* Pricing Inputs */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-[#111111] mb-1">MRP (₹) *</label>
                  <input
                    type="number"
                    required
                    value={quickMrp}
                    onChange={(e) => setQuickMrp(e.target.value)}
                    className="w-full h-10 px-3 border border-[#E5E7EB] rounded-xl text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#111111] mb-1">Offer Price (₹)</label>
                  <input
                    type="number"
                    value={quickDiscounted}
                    onChange={(e) => setQuickDiscounted(e.target.value)}
                    placeholder="Optional"
                    className="w-full h-10 px-3 border border-[#E5E7EB] rounded-xl text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#111111] mb-1">Stock</label>
                  <input
                    type="number"
                    value={quickStock}
                    onChange={(e) => setQuickStock(e.target.value)}
                    className="w-full h-10 px-3 border border-[#E5E7EB] rounded-xl text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>

              {/* Featured Toggle */}
              <label className="flex items-center justify-between pt-1 cursor-pointer">
                <span className="font-medium text-[#111111]">Show as Featured Product</span>
                <input
                  type="checkbox"
                  checked={quickFeatured}
                  onChange={(e) => setQuickFeatured(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#111111]"
                />
              </label>

              <div className="flex items-center justify-between pt-3 border-t border-[#E5E7EB]">
                <Link
                  href={`/admin/products/${editingProduct.id}/edit`}
                  className="text-[11px] font-medium text-[#6B7280] hover:text-[#111111] underline"
                >
                  Open Full Specs Editor →
                </Link>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingProduct(null)}
                    className="h-9 px-4 rounded-full border border-[#E5E7EB] text-[#4B5563] hover:bg-[#F3F4F6] font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={quickSaving}
                    className="h-9 px-5 bg-[#111111] text-white hover:bg-black rounded-full font-medium inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{quickSaving ? "Saving..." : "Save Changes"}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
