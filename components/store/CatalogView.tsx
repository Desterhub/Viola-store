"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, ChevronDown, X, Check } from "lucide-react";
import { ProductCard } from "@/components/store/ProductCard";
import { formatINR } from "@/lib/utils/currency";

interface Subcategory {
  name: string;
  slug: string;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  brand_name?: string;
  price_mrp: number;
  price_discounted?: number | null;
  main_image_url?: string | null;
  stock_qty?: number;
  category_slug?: string;
  subcategory_slug?: string;
}

interface CatalogViewProps {
  title: string;
  description?: string;
  bannerImage?: string;
  breadcrumb: Array<{ label: string; href?: string }>;
  categorySlug?: string;
  subcategories?: Subcategory[];
  initialProducts: Product[];
  availableBrands?: string[];
  minPrice?: number;
  maxPrice?: number;
  isSearch?: boolean;
}

export function CatalogView({
  title,
  description = "Explore our range of premium audio gear for every listening space.",
  bannerImage = "/images/hero.jpg",
  breadcrumb,
  categorySlug,
  subcategories = [],
  initialProducts,
  availableBrands = [],
  minPrice = 10000,
  maxPrice = 500000,
  isSearch = false,
}: CatalogViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentSub = searchParams.get("sub") || "all";
  const initialBrandParam = searchParams.get("brand") || "";

  // Compute brands dynamically if not provided
  const brandsList = useMemo(() => {
    if (availableBrands.length > 0) return availableBrands;
    const set = new Set<string>();
    initialProducts.forEach((p) => {
      if (p.brand_name) set.add(p.brand_name);
    });
    return Array.from(set);
  }, [availableBrands, initialProducts]);

  // Pre-select brand when arriving via ?brand=slug (e.g. from Hero marquee)
  const matchedInitialBrands = useMemo(() => {
    if (!initialBrandParam) return [];
    const paramLow = initialBrandParam.toLowerCase();
    return brandsList.filter((b) => {
      const bSlug = b.toLowerCase().replace(/[^\w\s-]/g, "").replace(/\s+/g, "-");
      return b.toLowerCase() === paramLow || bSlug === paramLow || bSlug.includes(paramLow);
    });
  }, [initialBrandParam, brandsList]);

  const [selectedBrands, setSelectedBrands] = useState<string[]>(matchedInitialBrands);
  const [showAllBrands, setShowAllBrands] = useState(false);
  const [priceLimit, setPriceLimit] = useState<number>(maxPrice);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [sortBy, setSortBy] = useState<string>("featured");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Filter products client-side for smooth interaction
  const filteredProducts = useMemo(() => {
    let result = [...initialProducts];

    // Subcategory filter
    if (currentSub && currentSub !== "all") {
      result = result.filter((p) => p.subcategory_slug === currentSub);
    }

    // Brands filter
    if (selectedBrands.length > 0) {
      result = result.filter(
        (p) => p.brand_name && selectedBrands.includes(p.brand_name)
      );
    }

    // Price range
    result = result.filter((p) => {
      const price = p.price_discounted || p.price_mrp;
      return price <= priceLimit;
    });

    // In Stock
    if (onlyInStock) {
      result = result.filter((p) => (p.stock_qty ?? 0) > 0);
    }

    // Sorting
    if (sortBy === "price_asc") {
      result.sort((a, b) => (a.price_discounted || a.price_mrp) - (b.price_discounted || b.price_mrp));
    } else if (sortBy === "price_desc") {
      result.sort((a, b) => (b.price_discounted || b.price_mrp) - (a.price_discounted || a.price_mrp));
    } else if (sortBy === "name_asc") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    }

    return result;
  }, [initialProducts, currentSub, selectedBrands, priceLimit, onlyInStock, sortBy]);

  const toggleBrand = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  };

  const clearAllFilters = () => {
    setSelectedBrands([]);
    setPriceLimit(maxPrice);
    setOnlyInStock(false);
    if (categorySlug) {
      router.push(`/shop/${categorySlug}`);
    } else {
      router.push("/shop");
    }
  };

  const visibleBrands = showAllBrands ? brandsList : brandsList.slice(0, 8);

  return (
    <div className="w-full">
      {/* 1. Category Banner Strip matching Image 2 */}
      {!isSearch && (
        <section className="relative w-full h-[220px] sm:h-[260px] rounded-2xl overflow-hidden mb-6 bg-black text-white flex flex-col justify-end p-6 sm:p-10 shadow-sm">
          <Image
            src={bannerImage}
            alt={title}
            fill
            priority
            className="object-cover opacity-45 mix-blend-luminosity"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

          <div className="relative z-10 max-w-2xl">
            {/* Breadcrumb: Home / Speakers */}
            <div className="flex items-center gap-1.5 text-xs text-white/70 mb-2 font-normal">
              {breadcrumb.map((crumb, idx) => (
                <React.Fragment key={crumb.label}>
                  {idx > 0 && <span>/</span>}
                  {crumb.href ? (
                    <Link href={crumb.href} className="hover:text-white transition-colors">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="text-white">{crumb.label}</span>
                  )}
                </React.Fragment>
              ))}
            </div>

            <h1 className="text-3xl sm:text-4xl font-normal tracking-tight text-white mb-2">
              {title}
            </h1>
            <p className="text-xs sm:text-sm text-white/80 max-w-lg font-light leading-relaxed">
              {description}
            </p>
          </div>
        </section>
      )}

      {/* 2. Subcategory Pill Chips Row */}
      {subcategories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6 no-scrollbar">
          <Link
            href={categorySlug ? `/shop/${categorySlug}` : "/shop"}
            className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
              currentSub === "all" || !currentSub
                ? "bg-[#111111] text-white"
                : "bg-[#F3F4F6] text-[#111111] hover:bg-[#E5E7EB]"
            }`}
          >
            All
          </Link>
          {subcategories.map((sub) => {
            const isActive = currentSub === sub.slug;
            const subHref = categorySlug
              ? `/shop/${categorySlug}?sub=${sub.slug}`
              : `/shop?sub=${sub.slug}`;
            return (
              <Link
                key={sub.slug}
                href={subHref}
                className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? "bg-[#111111] text-white"
                    : "bg-[#F3F4F6] text-[#111111] hover:bg-[#E5E7EB]"
                }`}
              >
                {sub.name}
              </Link>
            );
          })}
        </div>
      )}

      {/* 3. Main Catalog Layout: Sticky Left Filter Panel + 3-col Grid */}
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Left Sticky Filter Panel (Desktop) */}
        <aside className="hidden lg:block w-60 shrink-0 sticky top-24 space-y-6 text-sm">
          {/* Brand Filter */}
          <div>
            <h3 className="font-medium text-[#111111] text-sm mb-3">Brand</h3>
            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {visibleBrands.map((b) => {
                const checked = selectedBrands.includes(b);
                return (
                  <label
                    key={b}
                    onClick={() => toggleBrand(b)}
                    className="flex items-center gap-2.5 cursor-pointer text-xs text-[#374151] hover:text-[#111111] select-none"
                  >
                    <div
                      className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                        checked ? "bg-[#111111] border-[#111111] text-white" : "border-[#D1D5DB] bg-white"
                      }`}
                    >
                      {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
                    </div>
                    <span>{b}</span>
                  </label>
                );
              })}
            </div>
            {brandsList.length > 8 && (
              <button
                onClick={() => setShowAllBrands(!showAllBrands)}
                className="mt-2.5 text-xs text-[#6B7280] hover:text-[#111111] font-medium"
              >
                {showAllBrands ? "View Less" : "View More +"}
              </button>
            )}
          </div>

          <div className="border-t border-[#E5E7EB] pt-5">
            <h3 className="font-medium text-[#111111] text-sm mb-2">Price Range</h3>
            <p className="text-xs text-[#6B7280] mb-3">
              {formatINR(minPrice)} – {formatINR(priceLimit)}
            </p>
            <input
              type="range"
              min={minPrice}
              max={maxPrice}
              step={5000}
              value={priceLimit}
              onChange={(e) => setPriceLimit(Number(e.target.value))}
              className="w-full accent-[#111111] h-1.5 bg-[#E5E7EB] rounded-lg cursor-pointer"
            />
          </div>

          <div className="border-t border-[#E5E7EB] pt-5 flex items-center justify-between">
            <span className="font-medium text-[#111111] text-sm">In Stock</span>
            <button
              onClick={() => setOnlyInStock(!onlyInStock)}
              className={`w-10 h-5 rounded-full transition-colors relative ${
                onlyInStock ? "bg-[#111111]" : "bg-[#E5E7EB]"
              }`}
              aria-label="Toggle in-stock filter"
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-0.5 ${
                  onlyInStock ? "left-5.5 translate-x-1" : "left-0.5"
                }`}
              />
            </button>
          </div>

          {(selectedBrands.length > 0 || priceLimit < maxPrice || onlyInStock || currentSub !== "all") && (
            <button
              onClick={clearAllFilters}
              className="w-full py-2 px-3 text-xs text-[#6B7280] hover:text-[#111111] border border-[#E5E7EB] hover:border-[#111111] rounded-full transition-colors"
            >
              Clear all filters
            </button>
          )}
        </aside>

        {/* Right Content Area: Toolbar + Product Grid */}
        <div className="flex-1 w-full">
          {/* Toolbar */}
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <span className="text-sm text-[#6B7280]">
                {filteredProducts.length} {filteredProducts.length === 1 ? "Product" : "Products"}
              </span>
              {/* Mobile Filter Button */}
              <button
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden flex items-center gap-1.5 px-3 py-1.5 bg-[#F3F4F6] text-xs font-medium rounded-full text-[#111111]"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.5} />
                Filters
              </button>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#6B7280] hidden sm:inline">Sort by</span>
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="appearance-none bg-transparent border border-[#E5E7EB] rounded-lg px-3 py-1.5 pr-8 text-xs text-[#111111] font-medium focus:outline-none focus:border-[#111111] cursor-pointer"
                >
                  <option value="featured">Featured</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="name_asc">Name A-Z</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#6B7280] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Product Grid: 3 columns desktop, 2 columns mobile matching Image 2 */}
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 sm:gap-5">
              {filteredProducts.map((p) => (
                <ProductCard
                  key={p.id}
                  id={p.id}
                  name={p.name}
                  slug={p.slug}
                  brandName={p.brand_name}
                  priceMrp={p.price_mrp}
                  priceDiscounted={p.price_discounted}
                  mainImageUrl={p.main_image_url}
                  stockQty={p.stock_qty}
                  showWishlist={true}
                />
              ))}
            </div>
          ) : (
            <div className="py-20 text-center bg-[#F3F4F6] rounded-2xl p-8">
              <p className="text-sm font-medium text-[#111111] mb-1">
                No products match your filters
              </p>
              <p className="text-xs text-[#6B7280] mb-4">
                Try adjusting your brand, price range, or category selections.
              </p>
              <button
                onClick={clearAllFilters}
                className="px-5 py-2 bg-[#111111] text-white rounded-full text-xs font-medium hover:bg-[#222222] transition-colors"
              >
                Clear Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer / Bottom Sheet */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm lg:hidden">
          <div className="bg-white w-full max-w-md rounded-t-2xl sm:rounded-2xl p-6 max-h-[85vh] overflow-y-auto space-y-6 animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <h2 className="text-base font-medium text-[#111111]">Filters</h2>
              <button
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1 text-[#6B7280] hover:text-[#111111]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Brands in Mobile Drawer */}
            <div>
              <h3 className="font-medium text-xs text-[#111111] uppercase tracking-wider mb-3">
                Brand
              </h3>
              <div className="space-y-2.5 max-h-48 overflow-y-auto">
                {brandsList.map((b) => {
                  const checked = selectedBrands.includes(b);
                  return (
                    <label
                      key={b}
                      onClick={() => toggleBrand(b)}
                      className="flex items-center gap-2.5 cursor-pointer text-xs text-[#374151]"
                    >
                      <div
                        className={`w-4 h-4 rounded border flex items-center justify-center ${
                          checked ? "bg-[#111111] border-[#111111] text-white" : "border-[#D1D5DB]"
                        }`}
                      >
                        {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
                      </div>
                      <span>{b}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Price Range */}
            <div>
              <h3 className="font-medium text-xs text-[#111111] uppercase tracking-wider mb-2">
                Price Up to {formatINR(priceLimit)}
              </h3>
              <input
                type="range"
                min={minPrice}
                max={maxPrice}
                step={5000}
                value={priceLimit}
                onChange={(e) => setPriceLimit(Number(e.target.value))}
                className="w-full accent-[#111111] h-1.5 bg-[#E5E7EB] rounded-lg cursor-pointer"
              />
            </div>

            {/* In Stock */}
            <div className="flex items-center justify-between pt-2">
              <span className="font-medium text-sm text-[#111111]">In Stock Only</span>
              <button
                onClick={() => setOnlyInStock(!onlyInStock)}
                className={`w-10 h-5 rounded-full transition-colors relative ${
                  onlyInStock ? "bg-[#111111]" : "bg-[#E5E7EB]"
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-0.5 ${
                    onlyInStock ? "left-5.5 translate-x-1" : "left-0.5"
                  }`}
                />
              </button>
            </div>

            {/* Action buttons */}
            <div className="pt-4 flex gap-3">
              <button
                onClick={clearAllFilters}
                className="flex-1 py-2.5 text-xs font-medium border border-[#E5E7EB] rounded-full text-[#111111]"
              >
                Reset
              </button>
              <button
                onClick={() => setMobileFiltersOpen(false)}
                className="flex-1 py-2.5 text-xs font-medium bg-[#111111] text-white rounded-full"
              >
                Apply Filters ({filteredProducts.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
