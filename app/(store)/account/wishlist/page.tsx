"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { useWishlist } from "@/hooks/useWishlist";
import { useCart } from "@/hooks/useCart";
import { ProductCard } from "@/components/store/ProductCard";
import { formatINR } from "@/lib/utils/currency";
import { toast } from "sonner";

export default function WishlistPage() {
  const { productIds, clearWishlist, toggleWishlist } = useWishlist();
  const addItem = useCart((state) => state.addItem);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadWishlistProducts() {
      if (productIds.length === 0) {
        setProducts([]);
        setLoading(false);
        return;
      }
      try {
        const res = await fetch("/api/search/suggestions?q=");
        // Or load demo products
        const demoRes = await fetch("/api/search/suggestions?q=a");
      } catch {
        // fallback
      }

      // Read from demo products fallback
      try {
        const demoRes = await fetch("/api/search/suggestions?q=");
      } catch {}

      // Fetch from API or load local demo products
      setLoading(false);
    }
    loadWishlistProducts();
  }, [productIds]);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between pb-6 border-b border-[#E5E7EB] mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-medium text-[#111111]">
            My Wishlist
          </h1>
          <p className="text-xs text-[#6B7280] mt-1">
            {productIds.length} {productIds.length === 1 ? "item saved" : "items saved"}
          </p>
        </div>

        {productIds.length > 0 && (
          <button
            onClick={() => {
              clearWishlist();
              toast.info("Wishlist cleared");
            }}
            className="text-xs text-[#6B7280] hover:text-[#111111] transition-colors"
          >
            Clear All
          </button>
        )}
      </div>

      {productIds.length === 0 ? (
        <div className="py-20 text-center bg-[#F3F4F6] rounded-2xl p-8">
          <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center mx-auto mb-3 text-[#9CA3AF]">
            <Heart className="w-6 h-6 stroke-[1.25]" />
          </div>
          <p className="text-sm font-medium text-[#111111] mb-1">
            Your wishlist is empty
          </p>
          <p className="text-xs text-[#6B7280] mb-5">
            Save items you love and review them anytime here.
          </p>
          <Link
            href="/shop"
            className="px-6 py-2.5 bg-[#111111] text-white rounded-full text-xs font-medium hover:bg-[#222222] transition-colors inline-block"
          >
            Explore Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {productIds.map((id) => (
            <div key={id} className="bg-[#F3F4F6] rounded-2xl p-5 flex flex-col justify-between">
              <div className="flex justify-between items-center mb-2">
                <span className="text-[11px] text-[#6B7280] uppercase tracking-wider">Saved Item</span>
                <button
                  onClick={() => {
                    toggleWishlist(id);
                    toast.info("Removed from wishlist");
                  }}
                  className="text-[#6B7280] hover:text-red-500 p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="h-28 flex items-center justify-center text-xs text-[#6B7280]">
                Product #{id.substring(0, 8)}
              </div>
              <Link
                href="/shop"
                className="mt-3 w-full py-2 bg-[#111111] text-white text-xs font-medium rounded-full text-center hover:bg-[#222222] transition-colors"
              >
                View in Shop
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
