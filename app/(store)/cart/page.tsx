"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { formatINR } from "@/lib/utils/currency";
import { AuthPurchaseModal } from "@/components/store/AuthPurchaseModal";

export default function CartPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const { items, updateQuantity, removeItem, clearCart, getSubtotal } = useCart();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 text-center text-sm text-[#6B7280]">Loading cart...</div>;
  }

  const subtotal = getSubtotal();
  const shippingFee = 0; // Free Pan-India Delivery
  const total = subtotal + shippingFee;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between pb-4 border-b border-[#E5E7EB] mb-8">
        <h1 className="text-2xl sm:text-3xl font-medium text-[#111111]">
          Shopping Cart ({items.length})
        </h1>
        {items.length > 0 && (
          <button
            onClick={clearCart}
            className="text-xs text-[#6B7280] hover:text-[#111111] transition-colors"
          >
            Clear Cart
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="py-20 text-center bg-[#F3F4F6] rounded-2xl p-8">
          <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center mx-auto mb-3 text-[#9CA3AF]">
            <ShoppingBag className="w-6 h-6 stroke-[1.25]" />
          </div>
          <p className="text-base font-medium text-[#111111] mb-1">
            Your cart is empty
          </p>
          <p className="text-xs text-[#6B7280] mb-5">
            Looks like you haven't added any audiophile gear to your cart yet.
          </p>
          <Link
            href="/shop"
            className="px-6 py-2.5 bg-[#111111] text-white rounded-full text-xs font-medium hover:bg-[#222222] transition-colors inline-block"
          >
            Explore Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Cart Line Items (2 Cols) */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => {
              const productHref = `/product/${item.slug || item.productId}`;
              return (
                <div
                  key={item.id}
                  className="bg-[#F3F4F6] rounded-2xl p-4 sm:p-5 flex items-center gap-4 sm:gap-6 border border-[#E5E7EB] hover:border-[#D1D5DB] transition-all"
                >
                  {/* Clickable Thumbnail -> Product Page in same tab */}
                  <Link
                    href={productHref}
                    className="relative w-20 h-20 bg-white rounded-xl overflow-hidden shrink-0 p-2 flex items-center justify-center transition-transform hover:scale-105"
                    title="Click to review product"
                  >
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-contain p-1"
                      />
                    ) : (
                      <ShoppingBag className="w-6 h-6 text-[#9CA3AF]" />
                    )}
                  </Link>

                  {/* Details with Clickable Name */}
                  <div className="flex-1 min-w-0">
                    <Link
                      href={productHref}
                      className="text-sm font-medium text-[#111111] hover:text-[#C9A227] transition-colors line-clamp-1 block mb-1"
                      title="Click to review product"
                    >
                      {item.name}
                    </Link>
                    {item.variant && (
                      <p className="text-xs text-[#6B7280] mb-1">{item.variant}</p>
                    )}
                    <p className="text-xs font-semibold text-[#111111]">
                      {formatINR(item.price)}
                    </p>
                  </div>

                  {/* Quantity Stepper */}
                  <div className="flex items-center border border-[#E5E7EB] rounded-full h-8 px-2 bg-white shrink-0">
                    <button
                      onClick={() => updateQuantity(item.id, item.qty - 1)}
                      className="p-1 text-[#6B7280] hover:text-[#111111]"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-7 text-center text-xs font-medium text-[#111111]">
                      {item.qty}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.id, item.qty + 1)}
                      className="p-1 text-[#6B7280] hover:text-[#111111]"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Remove Item Button */}
                  <button
                    onClick={() => removeItem(item.id)}
                    className="p-2 text-[#9CA3AF] hover:text-red-600 hover:bg-[#FEE2E2] rounded-full transition-all"
                    title="Remove item"
                    aria-label={`Remove ${item.name} from cart`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Order Summary (1 Col) */}
          <div className="bg-[#F3F4F6] rounded-2xl p-6 space-y-5 sticky top-24">
            <h2 className="text-base font-medium text-[#111111]">Order Summary</h2>

            <div className="space-y-3 text-xs text-[#4B5563]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-medium text-[#111111]">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Pan-India Delivery</span>
                <span className="text-[#15803D] font-medium">FREE</span>
              </div>
              <div className="border-t border-[#E5E7EB] pt-3 flex justify-between text-sm font-semibold text-[#111111]">
                <span>Total Amount</span>
                <span>{formatINR(total)}</span>
              </div>
            </div>

            <button
              onClick={() => {
                if (!user) {
                  setAuthModalOpen(true);
                  return;
                }
                router.push("/checkout");
              }}
              className="w-full h-11 bg-[#111111] text-white hover:bg-[#222222] rounded-full text-xs font-medium flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <p className="text-[11px] text-[#9CA3AF] text-center">
              Taxes calculated at checkout. 100% Secure Transaction.
            </p>
          </div>
        </div>
      )}

      {/* Auth Purchase Modal for non-logged in users */}
      <AuthPurchaseModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        nextUrl="/checkout"
      />
    </div>
  );
}
