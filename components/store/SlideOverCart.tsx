"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { formatINR } from "@/lib/utils/currency";
import { PillButton } from "@/components/common/PillButton";
import { AuthPurchaseModal } from "@/components/store/AuthPurchaseModal";

export function SlideOverCart() {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const { items, isOpen, closeCart, updateQty, removeItem, getSubtotal } = useCart();

  useEffect(() => {
    setAuthModalOpen(false);
    closeCart();
  }, [pathname, closeCart]);
  const subtotal = getSubtotal();

  const handleCheckoutClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    closeCart();
    router.push("/checkout");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
        onClick={closeCart}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col">
          {/* Header */}
          <div className="p-6 border-b border-[#E5E7EB] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#111111]" strokeWidth={1.5} />
              <h2 className="text-lg font-medium text-[#111111]">
                Shopping Cart ({items.reduce((s, i) => s + i.qty, 0)})
              </h2>
            </div>
            <button
              onClick={closeCart}
              className="p-2 text-[#6B7280] hover:text-[#111111] rounded-full hover:bg-[#F3F4F6] transition-colors"
              aria-label="Close cart"
            >
              <X className="w-5 h-5" strokeWidth={1.5} />
            </button>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <div className="w-16 h-16 rounded-full bg-[#F3F4F6] flex items-center justify-center mb-4">
                  <ShoppingBag className="w-8 h-8 text-[#9CA3AF]" strokeWidth={1.25} />
                </div>
                <h3 className="text-base font-medium text-[#111111] mb-1">Your cart is empty</h3>
                <p className="text-sm text-[#6B7280] mb-6 max-w-xs">
                  Looks like you haven't added any premium audio equipment yet.
                </p>
                <PillButton onClick={closeCart} variant="primary" size="md">
                  Explore Products
                </PillButton>
              </div>
            ) : (
              items.map((item) => {
                const productHref = `/product/${item.slug || item.productId}`;
                return (
                  <div
                    key={item.id}
                    className="flex gap-4 p-3.5 bg-[#F3F4F6] rounded-2xl border border-[#E5E7EB]/50 transition-all hover:border-[#D1D5DB]"
                  >
                    {/* Clickable Image -> Product Page in same tab */}
                    <Link
                      href={productHref}
                      onClick={closeCart}
                      className="relative w-20 h-20 bg-white rounded-xl overflow-hidden shrink-0 flex items-center justify-center transition-transform hover:scale-105"
                      title="View product details"
                    >
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          className="object-contain p-2"
                        />
                      ) : (
                        <ShoppingBag className="w-8 h-8 text-[#9CA3AF]" strokeWidth={1.25} />
                      )}
                    </Link>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          {/* Clickable Title -> Product Page in same tab */}
                          <Link
                            href={productHref}
                            onClick={closeCart}
                            className="text-sm font-medium text-[#111111] line-clamp-1 hover:text-[#C9A227] transition-colors"
                            title="Click to view product details"
                          >
                            {item.name}
                          </Link>
                          {/* Remove Item Button */}
                          <button
                            onClick={() => removeItem(item.id)}
                            className="p-1 text-[#9CA3AF] hover:text-[#DC2626] hover:bg-[#FEE2E2] rounded-full transition-all"
                            title="Remove from cart"
                            aria-label={`Remove ${item.name} from cart`}
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                          </button>
                        </div>
                        {item.variant && (
                          <p className="text-xs text-[#6B7280] mt-0.5">{item.variant}</p>
                        )}
                      </div>
                      <div className="flex items-center justify-between mt-3">
                        <div className="flex items-center bg-white rounded-full border border-[#E5E7EB] px-2 py-0.5 gap-2">
                          <button
                            onClick={() => updateQty(item.id, item.qty - 1)}
                            className="text-[#6B7280] hover:text-[#111111] p-0.5"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" strokeWidth={1.5} />
                          </button>
                          <span className="text-xs font-medium w-4 text-center">
                            {item.qty}
                          </span>
                          <button
                            onClick={() => updateQty(item.id, item.qty + 1)}
                            className="text-[#6B7280] hover:text-[#111111] p-0.5"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3 h-3" strokeWidth={1.5} />
                          </button>
                        </div>
                        <span className="text-sm font-semibold text-[#111111]">
                          {formatINR(item.price * item.qty)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer & Checkout CTA */}
          {items.length > 0 && (
            <div className="p-6 border-t border-[#E5E7EB] bg-white space-y-4">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-[#6B7280]">
                  <span>Subtotal</span>
                  <span>{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#6B7280]">
                  <span>Shipping</span>
                  <span className="text-[#16A34A] font-medium">Free</span>
                </div>
                <div className="flex justify-between text-base font-semibold text-[#111111] pt-2 border-t border-[#E5E7EB]">
                  <span>Total</span>
                  <span>{formatINR(subtotal)}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <Link
                  href="/cart"
                  onClick={closeCart}
                  className="w-full h-11 px-6 bg-white text-[#111111] border border-[#111111] hover:bg-[#F9FAFB] active:bg-[#F3F4F6] rounded-full text-sm font-medium inline-flex items-center justify-center transition-all"
                >
                  View Cart
                </Link>
                <div className="w-full">
                  <PillButton
                    onClick={handleCheckoutClick}
                    variant="primary"
                    className="w-full"
                    icon={<ArrowRight className="w-4 h-4" strokeWidth={1.5} />}
                    iconPosition="right"
                  >
                    Checkout
                  </PillButton>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Auth Purchase Modal for non-logged in guests */}
      <AuthPurchaseModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        nextUrl="/checkout"
      />
    </div>
  );
}
