"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart, ShoppingBag, Scale } from "lucide-react";
import { formatINR } from "@/lib/utils/currency";
import { useCart } from "@/hooks/useCart";
import { useWishlist } from "@/hooks/useWishlist";
import { useCompare } from "@/hooks/useCompare";
import { cn } from "@/lib/utils/cn";
import { toast } from "sonner";

export interface ProductCardProps {
  id: string;
  name: string;
  slug: string;
  brandName?: string;
  priceMrp: number;
  priceDiscounted?: number | null;
  mainImageUrl?: string | null;
  stockQty?: number;
  showWishlist?: boolean;
  className?: string;
}

export function ProductCard({
  id,
  name,
  slug,
  brandName,
  priceMrp,
  priceDiscounted,
  mainImageUrl,
  stockQty = 10,
  showWishlist = false,
  className,
}: ProductCardProps) {
  const addItem = useCart((state) => state.addItem);
  const toggleWishlist = useWishlist((state) => state.toggleWishlist);
  const isInWishlist = useWishlist((state) => state.isInWishlist(id));
  const toggleCompare = useCompare((state) => state.toggleCompare);
  const isInCompare = useCompare((state) => state.isInCompare(id));

  const effectivePrice = priceDiscounted || priceMrp;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (stockQty <= 0) {
      toast.error("This product is currently out of stock");
      return;
    }
    addItem({
      productId: id,
      name,
      slug,
      price: effectivePrice,
      image: mainImageUrl || undefined,
    });
    toast.success(`Added ${name} to cart`);
  };

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(id);
    if (!isInWishlist) {
      toast.success("Saved to wishlist");
    }
  };

  return (
    <div
      className={cn(
        "group relative bg-[#F9F7F3] rounded-2xl p-5 flex flex-col justify-between border border-[#EBE5DB] transition-all duration-200 hover:border-[#D8D0C0] hover:shadow-subtle",
        className
      )}
    >
      {/* Top Action Row: Compare Toggle & Wishlist */}
      <div className="flex justify-between items-center w-full mb-1 z-10">
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleCompare({
              id,
              name,
              slug,
              price_mrp: priceMrp,
              price_discounted: priceDiscounted,
              main_image_url: mainImageUrl,
              brand_name: brandName,
            });
          }}
          className={cn(
            "p-1.5 rounded-full text-xs transition-all flex items-center gap-1",
            isInCompare
              ? "bg-[#C9A227] text-black font-semibold shadow-xs"
              : "text-[#6B7280] hover:text-[#111111] hover:bg-white/80"
          )}
          title={isInCompare ? "In Comparison (Click to remove)" : "Compare Specs"}
        >
          <Scale className="w-3.5 h-3.5" strokeWidth={1.5} />
          {isInCompare && <span className="text-[10px] pr-1">Compared</span>}
        </button>

        {showWishlist && (
          <button
            onClick={handleWishlistToggle}
            className="p-1.5 text-[#6B7280] hover:text-[#111111] transition-colors rounded-full hover:bg-white/80"
            aria-label={isInWishlist ? "Remove from wishlist" : "Add to wishlist"}
          >
            <Heart
              className={cn("w-4 h-4 transition-colors", isInWishlist && "fill-[#111111] text-[#111111]")}
              strokeWidth={1.25}
            />
          </button>
        )}
      </div>

      {/* Main product card clickable link */}
      <Link href={`/product/${slug}`} className="flex-1 flex flex-col">
        {/* Contained image area ~150px tall */}
        <div className="relative w-full h-[150px] my-1 flex items-center justify-center overflow-hidden">
          {mainImageUrl ? (
            <Image
              src={mainImageUrl}
              alt={name}
              fill
              unoptimized={
                mainImageUrl.startsWith("data:") ||
                mainImageUrl.startsWith("http")
              }
              sizes="(max-width: 768px) 50vw, 260px"
              className="object-contain p-1.5 group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-[#9CA3AF]">
              <ShoppingBag className="w-10 h-10 stroke-[1.25]" />
            </div>
          )}
        </div>

        {/* Product Meta matching Image 1 */}
        <div className="mt-3 text-left">
          {brandName && (
            <p className="text-[11px] font-medium text-[#6B7280] uppercase tracking-wider mb-1">
              {brandName}
            </p>
          )}
          <h3 className="text-[14px] font-normal text-[#111111] line-clamp-1 group-hover:text-black">
            {name}
          </h3>

          {/* Pricing - weight 600, en-IN grouping */}
          <div className="flex items-center gap-2 mt-1.5">
            <span className="text-[16px] font-semibold text-[#111111]">
              {formatINR(effectivePrice)}
            </span>
            {priceDiscounted && (
              <span className="text-xs text-[#9CA3AF] line-through">
                {formatINR(priceMrp)}
              </span>
            )}
          </div>
        </div>
      </Link>

      {/* Black pill "Add to Cart" button with bag icon */}
      <div className="mt-4 pt-1">
        <button
          onClick={handleAddToCart}
          disabled={stockQty <= 0}
          className="w-full h-10 px-4 bg-[#111111] text-white hover:bg-[#222222] rounded-full text-xs font-medium inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"
        >
          <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.35} />
          <span>{stockQty <= 0 ? "Out of Stock" : "Add to Cart"}</span>
        </button>
      </div>
    </div>
  );
}
