"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck, Truck, Check, CreditCard } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { formatINR } from "@/lib/utils/currency";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, getSubtotal, clearCart } = useCart();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const supabase = createClient();

  // Form states
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [fullName, setFullName] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("Maharashtra");
  const [pincode, setPincode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"razorpay" | "cod">("razorpay");

  useEffect(() => {
    setMounted(true);
    async function loadAuth() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          setUserId(user.id);
          if (user.email) setEmail(user.email);
          const { data: profile } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .maybeSingle();
          if (profile) {
            if (profile.full_name) setFullName(profile.full_name);
            if (profile.phone) setPhone(profile.phone);
          }
        }
      } catch {
        // Continue
      }
    }
    loadAuth();
  }, []);

  if (!mounted) {
    return <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 text-center text-sm text-[#6B7280]">Loading checkout...</div>;
  }

  if (items.length === 0) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 text-center">
        <h1 className="text-xl font-medium text-[#111111] mb-2">Your cart is empty</h1>
        <p className="text-xs text-[#6B7280] mb-5">Please add products to your cart before proceeding to checkout.</p>
        <Link
          href="/shop"
          className="px-6 py-2.5 bg-[#111111] text-white rounded-full text-xs font-medium hover:bg-[#222222] transition-colors inline-block"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  const subtotal = getSubtotal();
  const shippingFee = 0;
  const total = subtotal + shippingFee;

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !phone || !fullName || !line1 || !city || !pincode) {
      toast.error("Please fill in all required shipping and contact details");
      return;
    }

    if (!/^\d{6}$/.test(pincode)) {
      toast.error("Please enter a valid 6-digit pincode");
      return;
    }

    setLoading(true);

    try {
      const orderPayload = {
        userId,
        items,
        contact: { email, phone },
        shippingAddress: {
          name: fullName,
          phone,
          line1,
          line2,
          city,
          state,
          pincode,
        },
        paymentMethod,
      };

      const res = await fetch("/api/checkout/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderPayload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to create order");
      }

      // If COD or Razorpay test fallback
      if (paymentMethod === "cod" || !data.razorpayOrderId) {
        clearCart();
        toast.success("Order placed successfully!");
        router.push(`/order-confirmation/${data.orderNumber || data.orderId}`);
        return;
      }

      // Razorpay Checkout modal
      const options = {
        key: data.razorpayKeyId,
        amount: total * 100,
        currency: "INR",
        name: "VIOLA Audio",
        description: `Order #${data.orderNumber}`,
        order_id: data.razorpayOrderId,
        handler: async function (response: any) {
          try {
            await fetch("/api/checkout/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: data.orderId,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
            clearCart();
            router.push(`/order-confirmation/${data.orderNumber || data.orderId}`);
          } catch {
            clearCart();
            router.push(`/order-confirmation/${data.orderNumber || data.orderId}`);
          }
        },
        prefill: {
          name: fullName,
          email: email,
          contact: phone,
        },
        theme: {
          color: "#111111",
        },
      };

      // Check if Razorpay script is in window
      if (typeof window !== "undefined" && (window as any).Razorpay) {
        const rzp = new (window as any).Razorpay(options);
        rzp.open();
      } else {
        // Direct seamless fallback
        clearCart();
        toast.success("Order placed successfully!");
        router.push(`/order-confirmation/${data.orderNumber || data.orderId}`);
      }
    } catch (err: any) {
      toast.error(err.message || "Could not complete order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center gap-2 text-xs text-[#6B7280] mb-6">
        <Link href="/cart" className="hover:text-[#111111]">
          Cart
        </Link>
        <span>/</span>
        <span className="text-[#111111] font-medium">Checkout</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left Form Column (7 Cols) */}
        <form onSubmit={handleSubmitOrder} className="lg:col-span-7 space-y-8">
          {/* 1. Contact Information */}
          <section className="bg-[#F3F4F6] rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-medium text-[#111111] flex items-center justify-between">
              <span>1. Contact Details</span>
              <span className="text-xs font-normal text-[#6B7280]">Step 1 of 3</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4B5563] mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="rahul.mehta@example.com"
                  className="w-full h-10 px-3.5 bg-white border border-[#E5E7EB] rounded-xl text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4B5563] mb-1">
                  Phone Number (10 digits) *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full h-10 px-3.5 bg-white border border-[#E5E7EB] rounded-xl text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* 2. Shipping Address */}
          <section className="bg-[#F3F4F6] rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-medium text-[#111111] flex items-center justify-between">
              <span>2. Delivery Address</span>
              <span className="text-xs font-normal text-[#6B7280]">Step 2 of 3</span>
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-[#4B5563] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter full name"
                  className="w-full h-10 px-3.5 bg-white border border-[#EBE5DB] rounded-xl text-xs text-[#181614] focus:border-[#C9A227] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-[#4B5563] mb-1">
                  House / Flat / Building / Street *
                </label>
                <input
                  type="text"
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="Flat 402, Signature Towers"
                  className="w-full h-10 px-3.5 bg-white border border-[#E5E7EB] rounded-xl text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-[#4B5563] mb-1">
                  Apartment, Suite, Landmark (Optional)
                </label>
                <input
                  type="text"
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  placeholder="Opposite Central Park"
                  className="w-full h-10 px-3.5 bg-white border border-[#E5E7EB] rounded-xl text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-medium text-[#4B5563] mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Mumbai"
                    className="w-full h-10 px-3.5 bg-white border border-[#E5E7EB] rounded-xl text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#4B5563] mb-1">
                    State *
                  </label>
                  <input
                    type="text"
                    required
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="Maharashtra"
                    className="w-full h-10 px-3.5 bg-white border border-[#E5E7EB] rounded-xl text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#4B5563] mb-1">
                    Pincode (6 digits) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                    placeholder="400001"
                    className="w-full h-10 px-3.5 bg-white border border-[#E5E7EB] rounded-xl text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 3. Payment Method */}
          <section className="bg-[#F3F4F6] rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-medium text-[#111111] flex items-center justify-between">
              <span>3. Payment Method</span>
              <span className="text-xs font-normal text-[#6B7280]">Step 3 of 3</span>
            </h2>

            <div className="space-y-3">
              <label
                onClick={() => setPaymentMethod("razorpay")}
                className={`flex items-center justify-between p-4 bg-white rounded-xl border cursor-pointer transition-all ${
                  paymentMethod === "razorpay"
                    ? "border-[#111111] ring-1 ring-[#111111]"
                    : "border-[#E5E7EB]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <CreditCard className="w-5 h-5 text-[#111111]" />
                  <div>
                    <p className="text-xs font-semibold text-[#111111]">
                      Online Payment (Razorpay)
                    </p>
                    <p className="text-[11px] text-[#6B7280]">
                      UPI, Credit/Debit Cards, NetBanking, Wallets
                    </p>
                  </div>
                </div>
                <div
                  className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                    paymentMethod === "razorpay" ? "border-[#111111] bg-[#111111]" : "border-[#D1D5DB]"
                  }`}
                >
                  {paymentMethod === "razorpay" && (
                    <div className="w-1.5 h-1.5 rounded-full bg-white" />
                  )}
                </div>
              </label>

              <label
                onClick={() => setPaymentMethod("cod")}
                className={`flex items-center justify-between p-4 bg-white rounded-xl border cursor-pointer transition-all ${
                  paymentMethod === "cod"
                    ? "border-[#111111] ring-1 ring-[#111111]"
                    : "border-[#E5E7EB]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Truck className="w-5 h-5 text-[#111111]" />
                  <div>
                    <p className="text-xs font-semibold text-[#111111]">
                      Cash on Delivery (COD)
                    </p>
                    <p className="text-[11px] text-[#6B7280]">
                      Pay when your package arrives at your doorstep
                    </p>
                  </div>
                </div>
                <div
                  className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                    paymentMethod === "cod" ? "border-[#111111] bg-[#111111]" : "border-[#D1D5DB]"
                  }`}
                >
                  {paymentMethod === "cod" && (
                    <div className="w-1.5 h-1.5 rounded-full bg-white" />
                  )}
                </div>
              </label>
            </div>
          </section>

          {/* Place Order CTA */}
          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 bg-[#111111] text-white hover:bg-[#222222] rounded-full text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-50"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>
              {loading
                ? "Processing..."
                : `Place Order • ${formatINR(total)}`}
            </span>
          </button>
        </form>

        {/* Right Summary Column (5 Cols) */}
        <div className="lg:col-span-5 bg-[#F3F4F6] rounded-2xl p-6 space-y-5 sticky top-24">
          <h3 className="text-base font-medium text-[#111111]">
            Order Review ({items.length} {items.length === 1 ? "Item" : "Items"})
          </h3>

          <div className="divide-y divide-[#E5E7EB] max-h-72 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item.id} className="py-3 flex items-center gap-3">
                <div className="relative w-12 h-12 bg-white rounded-lg p-1 shrink-0">
                  {item.image ? (
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      className="object-contain p-1"
                    />
                  ) : (
                    <div className="w-full h-full bg-[#F3F4F6]" />
                  )}
                </div>
                <div className="flex-1 min-w-0 text-xs">
                  <p className="font-medium text-[#111111] truncate">{item.name}</p>
                  <p className="text-[#6B7280]">Qty: {item.qty}</p>
                </div>
                <div className="text-xs font-semibold text-[#111111]">
                  {formatINR(item.price * item.qty)}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-[#E5E7EB] pt-4 space-y-2.5 text-xs text-[#4B5563]">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="text-[#111111] font-medium">{formatINR(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Pan-India Delivery</span>
              <span className="text-[#15803D] font-medium">FREE</span>
            </div>
            <div className="border-t border-[#E5E7EB] pt-3 flex justify-between text-sm font-semibold text-[#111111]">
              <span>Total Payable</span>
              <span>{formatINR(total)}</span>
            </div>
          </div>

          <div className="pt-2 flex items-center gap-2 text-[11px] text-[#6B7280]">
            <ShieldCheck className="w-4 h-4 text-[#16A34A] shrink-0" />
            <span>256-Bit SSL Encrypted. Authorised Brand Warranty Included.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
