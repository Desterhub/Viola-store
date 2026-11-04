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
  Package,
  MapPin,
  LogOut,
  ShieldCheck,
  LayoutDashboard,
  Sliders,
  Settings,
  Plus,
  ChevronRight,
  ArrowRight,
  LogIn,
  Sparkles,
  Radio,
} from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { useCart } from "@/hooks/useCart";
import { useWishlist } from "@/hooks/useWishlist";
import { useAuth } from "@/hooks/useAuth";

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

  const { user, isAdmin, displayName, logout } = useAuth();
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
          {/* Uniform Sidebar Menu Button (Desktop & Mobile) */}
          <div className="flex items-center">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="flex items-center gap-2 py-1.5 px-2.5 -ml-2 text-[#111111] hover:text-black rounded-full hover:bg-[#F3F4F6] transition-colors focus:outline-none group"
              aria-label="Open navigation sidebar"
            >
              <Menu className="w-5 h-5 group-hover:text-gold transition-colors" strokeWidth={1.5} />
              <span className="hidden xl:inline text-xs font-semibold uppercase tracking-wider text-[#736E67] group-hover:text-[#111111]">
                Menu
              </span>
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

            {/* Interactive Sound Lab link */}
            <Link
              href="/experience"
              className="flex items-center gap-1.5 px-3 py-1 bg-[#181614] text-[#E5C158] hover:text-white rounded-full text-xs font-semibold border border-[#C9A227]/40 shadow-xs transition-all hover:scale-105 ml-1"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#C9A227]" />
              <span>Sound Lab</span>
            </Link>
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
                  className="w-full h-9 pl-9 pr-3.5 bg-[#F8F6F2] border border-[#EBE5DB] rounded-full text-xs text-[#181614] placeholder:text-[#9CA3AF] focus:bg-white focus:border-[#C9A227] focus:outline-none transition-all"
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

            {/* Admin Quick Portal Pill on Desktop/Tablet */}
            {mounted && isAdmin && (
              <Link
                href="/admin/dashboard"
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-[#181614] text-[#E5C158] hover:text-white rounded-full text-xs font-medium border border-[#C9A227]/40 transition-colors shadow-sm"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#C9A227]" strokeWidth={1.5} />
                <span>Admin Portal</span>
              </Link>
            )}

            {/* Account Icon */}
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

      {/* Enhanced Sidebar Navigation Drawer (Desktop & Mobile) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-[88vw] max-w-sm sm:max-w-md bg-white shadow-2xl flex flex-col justify-between overflow-y-auto animate-in slide-in-from-left duration-300">
            <div className="p-5 sm:p-6 space-y-6">
              {/* Header inside drawer */}
              <div className="flex items-center justify-between pb-4 border-b border-[#E5E7EB]">
                <Logo size="md" />
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 text-[#6B7280] hover:text-[#111111] rounded-full hover:bg-[#F3F4F6] transition-colors"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" strokeWidth={1.5} />
                </button>
              </div>

              {/* Search inside drawer */}
              <form onSubmit={handleSearchSubmit}>
                <div className="relative">
                  <Search
                    className="absolute left-3.5 top-3 w-4 h-4 text-[#9CA3AF]"
                    strokeWidth={1.25}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search products, brands..."
                    className="w-full h-10 pl-10 pr-4 bg-[#F9F7F3] rounded-full text-xs text-[#181614] border border-[#EBE5DB] focus:outline-none focus:border-[#C9A227] transition-colors"
                  />
                </div>
              </form>

              {/* 1. Account Section in Sidebar Drawer */}
              <div className="space-y-3">
                <p className="text-[11px] font-semibold text-[#9CA3AF] uppercase tracking-wider">
                  Account
                </p>

                {user ? (
                  <div className="bg-[#F9F7F3] rounded-2xl p-4 border border-[#EBE5DB] space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="min-w-0">
                        <p className="text-xs text-[#736E67]">Signed in as</p>
                        <p className="text-sm font-semibold text-[#181614] truncate">
                          {displayName}
                        </p>
                        <p className="text-[11px] text-[#A39E93] truncate">{user.email}</p>
                      </div>
                      {isAdmin && (
                        <span className="px-2 py-0.5 bg-[#C9A227]/20 border border-[#C9A227]/40 text-[#9E7A14] text-[10px] font-bold rounded-full uppercase tracking-wider">
                          Admin
                        </span>
                      )}
                    </div>

                    <div className="pt-2 border-t border-[#EBE5DB] space-y-1">
                      <Link
                        href="/account/orders"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-[#181614] hover:bg-white transition-colors"
                      >
                        <span className="flex items-center gap-2.5">
                          <Package className="w-4 h-4 text-[#736E67]" strokeWidth={1.5} />
                          My Orders
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
                      </Link>

                      <Link
                        href="/account/wishlist"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-[#181614] hover:bg-white transition-colors"
                      >
                        <span className="flex items-center gap-2.5">
                          <Heart className="w-4 h-4 text-[#736E67]" strokeWidth={1.5} />
                          Wishlist
                        </span>
                        {wishlistCount > 0 ? (
                          <span className="px-2 py-0.5 bg-[#181614] text-white text-[10px] font-semibold rounded-full">
                            {wishlistCount}
                          </span>
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
                        )}
                      </Link>

                      <Link
                        href="/account/addresses"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-[#181614] hover:bg-white transition-colors"
                      >
                        <span className="flex items-center gap-2.5">
                          <MapPin className="w-4 h-4 text-[#736E67]" strokeWidth={1.5} />
                          Addresses
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
                      </Link>

                      <Link
                        href="/account/profile"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-[#181614] hover:bg-white transition-colors"
                      >
                        <span className="flex items-center gap-2.5">
                          <User className="w-4 h-4 text-[#736E67]" strokeWidth={1.5} />
                          Profile & Password
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="bg-[#F9F7F3] rounded-2xl p-4 border border-[#EBE5DB] space-y-3">
                    <div>
                      <p className="text-xs font-semibold text-[#181614]">Welcome to VIOLA</p>
                      <p className="text-[11px] text-[#736E67] mt-0.5">
                        Sign in to track orders, manage your wishlist, and checkout smoothly.
                      </p>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <Link
                        href="/login"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex-1 h-9 bg-[#181614] hover:bg-black text-white text-xs font-medium rounded-full flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>Sign In</span>
                      </Link>
                      <Link
                        href="/signup"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex-1 h-9 bg-white border border-[#EBE5DB] hover:border-[#181614] text-[#181614] text-xs font-medium rounded-full flex items-center justify-center transition-colors"
                      >
                        <span>Join VIOLA</span>
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Standout ADMIN ACCESS Section in Sidebar Drawer */}
              {isAdmin && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-semibold text-[#C9A227] uppercase tracking-wider flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#C9A227]" strokeWidth={1.75} />
                      Admin Control
                    </p>
                    <span className="px-2 py-0.5 bg-[#C9A227]/10 text-[#C9A227] text-[10px] font-bold tracking-wider uppercase rounded-full border border-[#C9A227]/30">
                      ADMINISTRATOR
                    </span>
                  </div>

                  {/* Primary High-Impact "ADMIN ACCESS" Button */}
                  <Link
                    href="/admin/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full bg-[#181614] hover:bg-black text-white p-3.5 rounded-2xl border border-[#C9A227]/40 shadow-sm flex items-center justify-between group transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#C9A227]/20 border border-[#C9A227]/40 flex items-center justify-center text-[#C9A227]">
                        <LayoutDashboard className="w-5 h-5" strokeWidth={1.75} />
                      </div>
                      <div className="text-left">
                        <div className="text-xs font-bold text-white tracking-wide">
                          ADMIN ACCESS
                        </div>
                        <p className="text-[10px] text-[#A39E93]">
                          Enter Full Admin Workspace
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#C9A227] group-hover:translate-x-1 transition-transform" />
                  </Link>

                  {/* Quick Admin Management Links */}
                  <div className="bg-[#181614]/5 rounded-2xl p-2.5 border border-[#EBE5DB] space-y-1">
                    <Link
                      href="/admin/products"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-[#181614] hover:bg-white transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <Package className="w-3.5 h-3.5 text-[#C9A227]" />
                        Products Manager
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
                    </Link>

                    <Link
                      href="/admin/orders"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-[#181614] hover:bg-white transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <ShoppingBag className="w-3.5 h-3.5 text-[#C9A227]" />
                        Orders
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
                    </Link>

                    <Link
                      href="/admin/inventory"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-[#181614] hover:bg-white transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <Sliders className="w-3.5 h-3.5 text-[#C9A227]" />
                        Inventory
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
                    </Link>

                    <Link
                      href="/admin/settings"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-[#181614] hover:bg-white transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <Settings className="w-3.5 h-3.5 text-[#C9A227]" />
                        Store Settings
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
                    </Link>

                    <div className="pt-1">
                      <Link
                        href="/admin/products/new"
                        onClick={() => setMobileMenuOpen(false)}
                        className="w-full h-8 bg-[#C9A227] hover:bg-[#B38F1E] text-black font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                        <span>Add New Product</span>
                      </Link>
                    </div>
                  </div>
                </div>
              )}

              {/* 3. Shop Audio Section (Consolidated under single Shop button) */}
              <div className="space-y-3">
                <p className="text-[11px] font-semibold text-[#9CA3AF] uppercase tracking-wider">
                  Shop Audio
                </p>

                {/* Primary Shop Button linking to full segregated shop */}
                <Link
                  href="/shop"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full h-11 px-4 bg-[#181614] hover:bg-black text-white text-xs font-medium rounded-2xl flex items-center justify-between shadow-subtle transition-all"
                >
                  <span className="flex items-center gap-2.5">
                    <ShoppingBag className="w-4 h-4 text-[#C9A227]" strokeWidth={1.5} />
                    <span>Explore Complete Shop</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#C9A227]" />
                </Link>

                {/* Clean 5-Category Quick Jump Links (No clutter of 30+ subcategories) */}
                <div className="bg-[#F9F7F3] rounded-2xl p-2 border border-[#EBE5DB] space-y-0.5">
                  {NAVIGATION_CATEGORIES.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/shop/${cat.slug}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs text-[#181614] hover:bg-white transition-colors"
                    >
                      <span className="font-medium">{cat.name}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
                    </Link>
                  ))}
                  <Link
                    href="/brands"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold text-[#8C6D14] hover:bg-white transition-colors border-t border-[#EBE5DB]/60"
                  >
                    <span>Explore All Official Brands →</span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#8C6D14]" />
                  </Link>
                </div>
              </div>

              {/* 4. Standout VIOLA Sound Lab in Mobile Drawer */}
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold text-[#C9A227] uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#C9A227]" />
                  Virtual Sound Suite
                </p>
                <Link
                  href="/experience"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full bg-[#181614] hover:bg-black text-white p-3.5 rounded-2xl border border-[#C9A227]/40 shadow-sm flex items-center justify-between group transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#C9A227]/20 border border-[#C9A227]/40 flex items-center justify-center text-[#C9A227]">
                      <Radio className="w-5 h-5" strokeWidth={1.75} />
                    </div>
                    <div className="text-left">
                      <div className="text-xs font-bold text-white tracking-wide">
                        VIOLA SOUND LAB
                      </div>
                      <p className="text-[10px] text-[#A39E93]">
                        Audition, Sound DNA Matcher & Rig Builder
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#C9A227] group-hover:translate-x-1 transition-transform" />
                </Link>

                <Link
                  href="/experience?tab=dna"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full bg-[#FCFAF6] hover:bg-white text-[#181614] p-3 rounded-2xl border border-[#C9A227]/40 flex items-center justify-between text-xs font-medium transition-all shadow-2xs"
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#C9A227]" />
                    <span>60-Sec Sound DNA Matcher</span>
                  </span>
                  <span className="text-[10px] text-[#C9A227] font-semibold">Start Quiz →</span>
                </Link>
              </div>
            </div>

            {/* Bottom: Logout (if signed in) & Support */}
            <div className="p-5 sm:p-6 border-t border-[#E5E7EB] bg-[#FAF8F5] space-y-3">
              {user && (
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#736E67] hover:text-red-600 rounded-xl hover:bg-red-50 transition-colors"
                >
                  <LogOut className="w-4 h-4" strokeWidth={1.5} />
                  <span>Logout from VIOLA</span>
                </button>
              )}

              <Link
                href="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 text-xs text-[#736E67] hover:text-[#181614] transition-colors"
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
