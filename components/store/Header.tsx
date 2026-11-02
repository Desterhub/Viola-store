"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  User,
  Heart,
  ShoppingBag,
  Menu,
  X,
} from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { useCart } from "@/hooks/useCart";
import { useWishlist } from "@/hooks/useWishlist";

import { NAVIGATION_CATEGORIES } from "@/lib/constants/navigation";
export { NAVIGATION_CATEGORIES };

export function Header() {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeCategoryHover, setActiveCategoryHover] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [searchSuggestions, setSearchSuggestions] = useState<{ products: any[]; brands: any[]; categories: any[] }>({
    products: [],
    brands: [],
    categories: [],
  });

  const cartTotalCount = useCart((state) => state.getTotalCount());
  const toggleCart = useCart((state) => state.toggleCart);
  const wishlistCount = useWishlist((state) => state.getCount());

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchSuggestions({ products: [], brands: [], categories: [] });
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search/suggestions?q=${encodeURIComponent(searchQuery.trim())}`);
        if (res.ok) {
          const data = await res.json();
          setSearchSuggestions(data);
        }
      } catch {
        // Ignore fetch errors
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchFocused(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-white border-b border-[#E5E7EB]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Mobile hamburger button */}
          <div className="flex items-center lg:hidden">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="p-1.5 -ml-1.5 text-[#111111] hover:text-black focus:outline-none"
              aria-label="Open mobile navigation"
            >
              <Menu className="w-5 h-5" strokeWidth={1.5} />
            </button>
          </div>

          {/* Logo on the left */}
          <div className="flex shrink-0 items-center">
            <Logo size="md" />
          </div>

          {/* Desktop Center Navigation - 14px weight 400 */}
          <nav className="hidden lg:flex items-center gap-8 text-[14px] font-normal text-[#111111]">
            {NAVIGATION_CATEGORIES.map((cat) => (
              <div
                key={cat.slug}
                className="relative py-5"
                onMouseEnter={() => setActiveCategoryHover(cat.slug)}
                onMouseLeave={() => setActiveCategoryHover(null)}
              >
                <Link
                  href={`/shop/${cat.slug}`}
                  className="transition-colors hover:text-gold flex items-center gap-1 font-normal"
                >
                  {cat.name}
                </Link>

                {/* Hover Mega Menu */}
                {activeCategoryHover === cat.slug && (
                  <div className="absolute top-full left-1/2 -translate-x-1/2 w-64 bg-white rounded-2xl shadow-floating border border-[#E5E7EB] py-3 px-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="text-[11px] font-semibold text-[#9CA3AF] uppercase tracking-wider px-3 py-1.5 border-b border-[#F3F4F6] mb-1">
                      {cat.name} Types
                    </div>
                    {cat.subcategories.map((sub) => (
                      <Link
                        key={sub.slug}
                        href={`/shop/${cat.slug}?sub=${sub.slug}`}
                        className="block px-3 py-1.5 text-xs text-[#374151] hover:text-[#111111] hover:bg-[#F3F4F6] rounded-xl transition-colors"
                        onClick={() => setActiveCategoryHover(null)}
                      >
                        {sub.name}
                      </Link>
                    ))}
                    <div className="pt-2 mt-1 border-t border-[#F3F4F6] px-3">
                      <Link
                        href={`/shop/${cat.slug}`}
                        className="text-xs text-gold font-medium hover:underline inline-flex items-center gap-1"
                        onClick={() => setActiveCategoryHover(null)}
                      >
                        View all {cat.name} →
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </nav>

          {/* Right side: Search bar & Icons */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Grey pill search bar - ~36px tall */}
            <form
              onSubmit={handleSearchSubmit}
              className="relative hidden md:block w-52 lg:w-64"
            >
              <div className="relative flex items-center">
                <Search
                  className="absolute left-3 w-4 h-4 text-[#9CA3AF] pointer-events-none"
                  strokeWidth={1.25}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
                  placeholder="Search for products, brands..."
                  className="w-full h-9 pl-9 pr-3.5 bg-[#F3F4F6] border border-transparent rounded-full text-xs text-[#111111] placeholder:text-[#9CA3AF] focus:bg-white focus:border-[#E5E7EB] focus:outline-none transition-all"
                />
              </div>

              {/* Quick Search Dropdown suggestions */}
              {searchFocused && (
                <div className="absolute top-11 left-0 right-0 w-72 bg-white rounded-2xl shadow-floating border border-[#E5E7EB] p-3 z-50 text-xs">
                  {searchSuggestions.products.length > 0 ? (
                    <div>
                      <p className="font-medium text-[#9CA3AF] uppercase tracking-wider mb-2 px-2 text-[10px]">
                        Products
                      </p>
                      <div className="space-y-1 mb-3">
                        {searchSuggestions.products.map((p: any) => (
                          <Link
                            key={p.id || p.slug}
                            href={`/product/${p.slug}`}
                            className="block px-2.5 py-1.5 hover:bg-[#F3F4F6] rounded-xl text-[#111111] transition-colors"
                            onMouseDown={() => router.push(`/product/${p.slug}`)}
                          >
                            <div className="font-medium truncate">{p.name}</div>
                            <div className="text-[11px] text-[#6B7280]">
                              {p.brand_name || p.brand?.name}
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <p className="font-medium text-[#9CA3AF] uppercase tracking-wider mb-2 px-2 text-[10px]">
                    Categories
                  </p>
                  <div className="flex flex-wrap gap-1.5 px-1">
                    {["Speakers", "Turntables", "Amplifiers", "Subwoofers"].map((cat) => (
                      <Link
                        key={cat}
                        href={`/shop/${cat.toLowerCase()}`}
                        className="px-2.5 py-1 bg-[#F3F4F6] hover:bg-[#E5E7EB] rounded-full text-[#111111] text-[11px] transition-colors"
                        onMouseDown={() => router.push(`/shop/${cat.toLowerCase()}`)}
                      >
                        {cat}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </form>

            {/* Account Icon - ~20px thin line */}
            <Link
              href="/account/orders"
              className="p-2 text-[#111111] hover:text-black rounded-full hover:bg-[#F3F4F6] transition-colors"
              aria-label="My Account"
            >
              <User className="w-5 h-5" strokeWidth={1.25} />
            </Link>

            {/* Wishlist Icon */}
            <Link
              href="/account/wishlist"
              className="relative p-2 text-[#111111] hover:text-black rounded-full hover:bg-[#F3F4F6] transition-colors"
              aria-label="Wishlist"
            >
              <Heart className="w-5 h-5" strokeWidth={1.25} />
              {mounted && wishlistCount > 0 && (
                <span className="absolute top-1 right-1 h-3.5 w-3.5 bg-[#111111] text-white text-[9px] font-semibold rounded-full flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Cart Icon */}
            <button
              onClick={toggleCart}
              className="relative p-2 text-[#111111] hover:text-black rounded-full hover:bg-[#F3F4F6] transition-colors"
              aria-label="Shopping Cart"
            >
              <ShoppingBag className="w-5 h-5" strokeWidth={1.25} />
              {mounted && cartTotalCount > 0 && (
                <span className="absolute top-1 right-1 h-3.5 w-3.5 bg-[#111111] text-white text-[9px] font-semibold rounded-full flex items-center justify-center">
                  {cartTotalCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-4/5 max-w-sm bg-white p-6 shadow-xl flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-[#E5E7EB]">
                <Logo size="md" />
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 text-[#6B7280] hover:text-[#111111]"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" strokeWidth={1.5} />
                </button>
              </div>

              {/* Mobile Search */}
              <form onSubmit={handleSearchSubmit} className="mt-4">
                <div className="relative">
                  <Search
                    className="absolute left-3 top-2.5 w-4 h-4 text-[#9CA3AF]"
                    strokeWidth={1.25}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search products, brands..."
                    className="w-full h-9 pl-9 pr-3 bg-[#F3F4F6] rounded-full text-xs text-[#111111] focus:outline-none"
                  />
                </div>
              </form>

              {/* Categories Accordion */}
              <div className="mt-6 space-y-4">
                <p className="text-[11px] font-semibold text-[#9CA3AF] uppercase tracking-wider">
                  Categories
                </p>
                {NAVIGATION_CATEGORIES.map((cat) => (
                  <div key={cat.slug} className="border-b border-[#F3F4F6] pb-3">
                    <Link
                      href={`/shop/${cat.slug}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="block text-sm font-medium text-[#111111] mb-1.5"
                    >
                      {cat.name}
                    </Link>
                    <div className="pl-2 space-y-1">
                      {cat.subcategories.slice(0, 5).map((sub) => (
                        <Link
                          key={sub.slug}
                          href={`/shop/${cat.slug}?sub=${sub.slug}`}
                          onClick={() => setMobileMenuOpen(false)}
                          className="block text-xs text-[#6B7280] hover:text-[#111111]"
                        >
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Account & Support Links */}
            <div className="pt-6 border-t border-[#E5E7EB] space-y-3">
              <Link
                href="/account/orders"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 text-xs font-medium text-[#111111]"
              >
                <User className="w-4 h-4" strokeWidth={1.25} />
                My Account
              </Link>
              <Link
                href="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className="block text-xs text-[#6B7280]"
              >
                Need Help? Contact Support
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
