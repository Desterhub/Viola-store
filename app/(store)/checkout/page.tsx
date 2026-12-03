"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck, Truck, Check, CreditCard, MapPin, Plus, Trash2, Edit2, ArrowRight, MessageCircle } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useAdminStore } from "@/hooks/useAdminStore";
import { formatINR } from "@/lib/utils/currency";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

const RAZORPAY_PUBLIC_KEY = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "";
const isRazorpayConfigured = Boolean(
  RAZORPAY_PUBLIC_KEY && !RAZORPAY_PUBLIC_KEY.toLowerCase().includes("placeholder")
);
const WHATSAPP_ORDER_NUMBER = "918424034536";

interface SavedAddress {
  id: string;
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  is_default?: boolean;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, getSubtotal, removeItem, clearCart } = useCart();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const supabase = createClient();

  // Saved Addresses State
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [saveToAccount, setSaveToAccount] = useState(false);

  // Form states
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [fullName, setFullName] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("Mumbai");
  const [state, setState] = useState("Maharashtra");
  const [pincode, setPincode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"razorpay" | "cod" | "whatsapp">(
    isRazorpayConfigured ? "razorpay" : "whatsapp"
  );

  const applyAddressToForm = (addr: SavedAddress) => {
    setSelectedAddressId(addr.id);
    if (addr.name) setFullName(addr.name);
    if (addr.phone) setPhone(addr.phone);
    if (addr.line1) setLine1(addr.line1);
    setLine2(addr.line2 || "");
    if (addr.city) setCity(addr.city);
    if (addr.state) setState(addr.state);
    if (addr.pincode) setPincode(addr.pincode);
  };

  useEffect(() => {
    setMounted(true);
    async function loadAuth() {
      let resolvedUserId: string | null = null;
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          resolvedUserId = user.id;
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
        // Fallback to signed session below
      }

      if (!resolvedUserId) {
        try {
          const sessionRes = await fetch("/api/auth/session", { cache: "no-store" });
          if (sessionRes.ok) {
            const sessionJson = await sessionRes.json();
            if (sessionJson?.authenticated && sessionJson?.user) {
              resolvedUserId = sessionJson.user.id;
              setUserId(sessionJson.user.id);
              if (sessionJson.user.email) setEmail(sessionJson.user.email);
              if (sessionJson.profile?.full_name) setFullName(sessionJson.profile.full_name);
              if (sessionJson.profile?.phone) setPhone(sessionJson.profile.phone);
            }
          }
        } catch {
          // Guest checkout
        }
      }

      if (resolvedUserId) {
        let fetchedAddresses: SavedAddress[] = [];
        try {
          const res = await fetch("/api/account/addresses");
          if (res.ok) {
            const json = await res.json();
            if (json.addresses && json.addresses.length > 0) {
              fetchedAddresses = json.addresses;
            }
          }
        } catch {
          // Fallback to direct supabase query
        }

        if (fetchedAddresses.length === 0) {
          try {
            const { data: dbAddrs } = await supabase
              .from("addresses")
              .select("*")
              .eq("user_id", resolvedUserId)
              .order("is_default", { ascending: false });
            if (dbAddrs && dbAddrs.length > 0) {
              fetchedAddresses = dbAddrs;
            }
          } catch {
            // Ignore
          }
        }

        if (fetchedAddresses.length > 0) {
          setSavedAddresses(fetchedAddresses);
          const defaultAddr = fetchedAddresses.find((a) => a.is_default) || fetchedAddresses[0];
          applyAddressToForm(defaultAddr);
        }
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

  const handleSelectSavedAddress = (addr: SavedAddress) => {
    applyAddressToForm(addr);
    setIsEditingAddress(false);
    toast.success(`Shipping to ${addr.name}`);
  };

  const handleAddNewAddressOption = () => {
    setSelectedAddressId(null);
    setIsEditingAddress(true);
    setLine1("");
    setLine2("");
    setPincode("");
  };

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
      // Optional: Save newly edited address to account if requested
      if (saveToAccount && userId && isEditingAddress) {
        try {
          await fetch("/api/account/addresses", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: fullName,
              phone,
              line1,
              line2,
              city,
              state,
              pincode,
              is_default: savedAddresses.length === 0,
            }),
          });
        } catch {
          // Ignore
        }
      }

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

      if (data.order) {
        useAdminStore.getState().recordPlacedOrder(data.order);
      }

      // WhatsApp concierge order: record order cleanly, send details on WhatsApp, redirect to confirmation
      if (paymentMethod === "whatsapp") {
        const orderRef = data.orderNumber || data.orderId;
        const linesSummary = items
          .map(
            (i) =>
              `- ${i.name}${i.variant ? ` (${i.variant})` : ""} x ${i.qty} = ${formatINR(i.price * i.qty)}`
          )
          .join("\n");
        const waMessage = [
          `Hello VIOLA Audio, I would like to confirm my order #${orderRef}:`,
          "",
          linesSummary,
          "",
          `Total: ${formatINR(total)}`,
          `Name: ${fullName}`,
          `Phone: ${phone}`,
          `Email: ${email}`,
          `Address: ${line1}${line2 ? `, ${line2}` : ""}, ${city}, ${state} - ${pincode}`,
        ].join("\n");

        const waUrl = `https://wa.me/${WHATSAPP_ORDER_NUMBER}?text=${encodeURIComponent(waMessage)}`;
        window.open(waUrl, "_blank", "noopener,noreferrer");
        clearCart();
        toast.success("Order placed! Opening WhatsApp to confirm with VIOLA Audio.");
        router.push(`/order-confirmation/${orderRef}`);
        return;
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

      if (typeof window !== "undefined" && (window as any).Razorpay) {
        const rzp = new (window as any).Razorpay(options);
        rzp.open();
      } else {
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
                  placeholder="name@example.com"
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
          <section className="bg-[#F3F4F6] rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-medium text-[#111111]">
                2. Delivery Address
              </h2>
              <span className="text-xs font-normal text-[#6B7280]">Step 2 of 3</span>
            </div>

            {/* Saved Addresses Picker (if available) */}
            {savedAddresses.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#111111] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#C9A227]" />
                    <span>Saved Delivery Addresses</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsEditingAddress(!isEditingAddress)}
                    className="text-xs text-[#111111] font-medium hover:underline inline-flex items-center gap-1"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>{isEditingAddress ? "Choose Saved" : "Edit / Change Address"}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {savedAddresses.map((addr) => {
                    const isSelected = selectedAddressId === addr.id && !isEditingAddress;
                    return (
                      <div
                        key={addr.id}
                        onClick={() => handleSelectSavedAddress(addr)}
                        className={`p-3.5 rounded-xl border cursor-pointer transition-all bg-white relative ${
                          isSelected
                            ? "border-[#111111] ring-2 ring-[#111111]/10 shadow-xs"
                            : "border-[#E5E7EB] hover:border-[#D1D5DB]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <span className="font-semibold text-xs text-[#111111]">
                            {addr.name}
                          </span>
                          {addr.is_default && (
                            <span className="text-[10px] bg-[#111111] text-white px-2 py-0.5 rounded-full font-medium">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#4B5563] line-clamp-2 leading-relaxed">
                          {addr.line1}
                          {addr.line2 ? `, ${addr.line2}` : ""}
                        </p>
                        <p className="text-[11px] text-[#6B7280] mt-1 font-medium">
                          {addr.city}, {addr.state} – {addr.pincode}
                        </p>
                        <p className="text-[10px] text-[#9CA3AF] mt-0.5">
                          Phone: {addr.phone}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleAddNewAddressOption}
                    className="text-xs text-[#4B5563] hover:text-[#111111] inline-flex items-center gap-1 font-medium"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Deliver to a completely different address</span>
                  </button>
                </div>
              </div>
            )}

            {/* Address Input Form (Always editable when opened or for guest) */}
            {(savedAddresses.length === 0 || isEditingAddress) && (
              <div className="pt-2 border-t border-[#E5E7EB] space-y-4 text-xs">
                {savedAddresses.length > 0 && (
                  <p className="text-[11px] font-semibold text-[#111111] uppercase tracking-wider">
                    {selectedAddressId ? "Edit Delivery Details:" : "New Delivery Address:"}
                  </p>
                )}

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
                    className="w-full h-10 px-3.5 bg-white border border-[#E5E7EB] rounded-xl text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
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

                {userId && isEditingAddress && (
                  <label className="flex items-center gap-2 pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveToAccount}
                      onChange={(e) => setSaveToAccount(e.target.checked)}
                      className="w-4 h-4 rounded text-[#111111] focus:ring-black"
                    />
                    <span className="text-xs text-[#4B5563]">
                      Save this address to my account for future orders
                    </span>
                  </label>
                )}
              </div>
            )}
          </section>

          {/* 3. Payment Method */}
          <section className="bg-[#F3F4F6] rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-medium text-[#111111] flex items-center justify-between">
              <span>3. Payment Method</span>
              <span className="text-xs font-normal text-[#6B7280]">Step 3 of 3</span>
            </h2>

            <div className="space-y-3">
              {isRazorpayConfigured && (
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
              )}

              <label
                onClick={() => setPaymentMethod("whatsapp")}
                className={`flex items-center justify-between p-4 bg-white rounded-xl border cursor-pointer transition-all ${
                  paymentMethod === "whatsapp"
                    ? "border-[#111111] ring-1 ring-[#111111]"
                    : "border-[#E5E7EB]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <MessageCircle className="w-5 h-5 text-[#111111]" />
                  <div>
                    <p className="text-xs font-semibold text-[#111111]">
                      Order via WhatsApp
                    </p>
                    <p className="text-[11px] text-[#6B7280]">
                      Confirm your order &amp; arrange payment directly on WhatsApp (+91 84240 34536)
                    </p>
                  </div>
                </div>
                <div
                  className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                    paymentMethod === "whatsapp" ? "border-[#111111] bg-[#111111]" : "border-[#D1D5DB]"
                  }`}
                >
                  {paymentMethod === "whatsapp" && (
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
            className="w-full h-12 bg-[#111111] text-white hover:bg-[#222222] rounded-full text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-50 cursor-pointer"
          >
            {paymentMethod === "whatsapp" ? (
              <MessageCircle className="w-4 h-4" />
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
            <span>
              {loading
                ? "Processing..."
                : paymentMethod === "whatsapp"
                ? `Place Order via WhatsApp • ${formatINR(total)}`
                : `Place Order • ${formatINR(total)}`}
            </span>
          </button>
        </form>

        {/* Right Summary Column (5 Cols) with Clickable Products & In-Line Remove */}
        <div className="lg:col-span-5 bg-[#F3F4F6] rounded-2xl p-6 space-y-5 sticky top-24">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-medium text-[#111111]">
              Order Review ({items.length} {items.length === 1 ? "Item" : "Items"})
            </h3>
            <Link
              href="/cart"
              className="text-xs text-[#6B7280] hover:text-[#111111] transition-colors"
            >
              Edit Cart
            </Link>
          </div>

          <div className="divide-y divide-[#E5E7EB] max-h-80 overflow-y-auto pr-1">
            {items.map((item) => {
              const productHref = `/product/${item.slug || item.productId}`;
              return (
                <div key={item.id} className="py-3 flex items-center gap-3 group">
                  {/* Clickable Image -> Product Page in same tab */}
                  <Link
                    href={productHref}
                    className="relative w-12 h-12 bg-white rounded-lg p-1 shrink-0 overflow-hidden border border-[#E5E7EB] hover:border-[#111111] transition-all"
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
                      <div className="w-full h-full bg-[#F3F4F6]" />
                    )}
                  </Link>

                  {/* Clickable Name */}
                  <div className="flex-1 min-w-0 text-xs">
                    <Link
                      href={productHref}
                      className="font-medium text-[#111111] hover:text-[#C9A227] transition-colors truncate block"
                      title="Click to review product"
                    >
                      {item.name}
                    </Link>
                    <p className="text-[#6B7280]">Qty: {item.qty}</p>
                  </div>

                  <div className="text-right flex items-center gap-2">
                    <div className="text-xs font-semibold text-[#111111]">
                      {formatINR(item.price * item.qty)}
                    </div>
                    {/* Direct Remove Item Button */}
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="p-1 text-[#9CA3AF] hover:text-red-600 hover:bg-[#FEE2E2] rounded-full transition-all"
                      title="Remove item"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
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
