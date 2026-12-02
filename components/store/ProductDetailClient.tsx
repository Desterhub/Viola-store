"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart,
  ShoppingBag,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Star,
  Minus,
  Plus,
  Sparkles,
  Disc,
  Radio,
  Layers,
  Compass,
  ArrowRight,
} from "lucide-react";
import { formatINR } from "@/lib/utils/currency";
import { useCart } from "@/hooks/useCart";
import { useWishlist } from "@/hooks/useWishlist";
import { useAuth } from "@/hooks/useAuth";
import { AuthPurchaseModal } from "@/components/store/AuthPurchaseModal";
import { RoomFitCalculator } from "@/components/store/RoomFitCalculator";
import { AcousticAnatomyViewer } from "@/components/store/AcousticAnatomyViewer";
import { toast } from "sonner";

interface SpecItem {
  key: string;
  value: string;
}

interface ProductData {
  id: string;
  name: string;
  slug: string;
  sku?: string;
  brand_name?: string;
  category_name?: string;
  category_slug?: string;
  subcategory_name?: string;
  subcategory_slug?: string;
  price_mrp: number;
  price_discounted?: number | null;
  stock_qty?: number;
  short_description?: string;
  description_html?: string;
  specs?: SpecItem[];
  main_image_url?: string | null;
  gallery_urls?: string[];
}

export function ProductDetailClient({ product }: { product: ProductData }) {
  const router = useRouter();
  const { user } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const addItem = useCart((state) => state.addItem);
  const toggleWishlist = useWishlist((state) => state.toggleWishlist);
  const isInWishlist = useWishlist((state) => state.isInWishlist(product.id));

  // Gallery thumbnails
  const gallery = product.gallery_urls && product.gallery_urls.length > 0
    ? product.gallery_urls
    : [product.main_image_url || "/images/demo/marantz-pm7000n.jpg"];

  // Ensure up to 5 thumbnails
  while (gallery.length < 5) {
    gallery.push(gallery[0]);
  }

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showAnatomy, setShowAnatomy] = useState(false);
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState<"description" | "specifications" | "reviews">("specifications");

  // Pincode check state
  const [pincode, setPincode] = useState("");
  const [pinLoading, setPinLoading] = useState(false);
  const [pinResult, setPinResult] = useState<{ serviceable: boolean; message: string } | null>(null);

  const effectivePrice = product.price_discounted || product.price_mrp;
  const hasDiscount = Boolean(product.price_discounted && product.price_discounted < product.price_mrp);
  const discountPercent = hasDiscount
    ? Math.round(((product.price_mrp - (product.price_discounted || 0)) / product.price_mrp) * 100)
    : 0;

  const inStock = (product.stock_qty ?? 10) > 0;
  const isLowStock = inStock && (product.stock_qty ?? 10) <= 5;

  const handleAddToCart = () => {
    if (!inStock) {
      toast.error("This product is currently out of stock.");
      return;
    }
    for (let i = 0; i < qty; i++) {
      addItem({
        productId: product.id,
        name: product.name,
        slug: product.slug,
        sku: product.sku,
        price: effectivePrice,
        image: product.main_image_url || undefined,
      });
    }
    toast.success(`Added ${qty} × ${product.name} to cart`);
  };

  const handleBuyNow = () => {
    if (!inStock) {
      toast.error("This product is currently out of stock.");
      return;
    }
    addItem({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      price: effectivePrice,
      image: product.main_image_url || undefined,
    });

    if (!user) {
      setAuthModalOpen(true);
      return;
    }

    router.push("/checkout");
  };

  const handlePincodeCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pincode)) {
      setPinResult({ serviceable: false, message: "Please enter a valid 6-digit pincode" });
      return;
    }

    setPinLoading(true);
    try {
      const res = await fetch("/api/delivery/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pincode }),
      });
      const data = await res.json();
      if (data.serviceable) {
        setPinResult({ serviceable: true, message: data.eta });
      } else {
        setPinResult({ serviceable: false, message: data.message || "Not serviceable" });
      }
    } catch {
      setPinResult({ serviceable: false, message: "Could not verify pincode" });
    } finally {
      setPinLoading(false);
    }
  };

  // Split specifications into two equal columns
  const specs = product.specs || [];
  const midPoint = Math.ceil(specs.length / 2);
  const col1Specs = specs.slice(0, midPoint);
  const col2Specs = specs.slice(midPoint);

  return (
    <div className="w-full">
      {/* Breadcrumb matching Image 2 */}
      <nav className="flex items-center gap-2 text-xs text-[#6B7280] mb-6 font-normal">
        <Link href="/" className="hover:text-[#111111] transition-colors">
          Home
        </Link>
        <span>/</span>
        <Link
          href={`/shop/${product.category_slug || "speakers"}`}
          className="hover:text-[#111111] transition-colors"
        >
          {product.category_name || "Speakers"}
        </Link>
        <span>/</span>
        <Link
          href={`/shop/${product.category_slug || "speakers"}?sub=${product.subcategory_slug || "floor-standing"}`}
          className="hover:text-[#111111] transition-colors"
        >
          {product.subcategory_name || "Floor-standing"}
        </Link>
        <span>/</span>
        <span className="text-[#111111] font-medium truncate max-w-xs sm:max-w-md">
          {product.name}
        </span>
      </nav>

      {/* Main Top Section: 2 Columns (Gallery Left, Info Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14 items-start mb-14">
        {/* Left Column: Gallery & Acoustic Anatomy */}
        <div className="space-y-4">
          {/* Top visual switcher bar */}
          <div className="flex items-center justify-between pb-1">
            <span className="text-[11px] font-semibold text-[#8C8270] uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#C9A227]" />
              <span>Acoustic Craftsmanship</span>
            </span>
            <button
              type="button"
              onClick={() => setShowAnatomy((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                showAnatomy
                  ? "bg-[#C9A227] text-black font-semibold shadow-xs"
                  : "bg-[#181614] text-white hover:bg-black"
              }`}
            >
              <span>{showAnatomy ? "Return to Gallery" : "Acoustic X-Ray Hotspots"}</span>
            </button>
          </div>

          {showAnatomy ? (
            <AcousticAnatomyViewer
              productName={product.name}
              categorySlug={product.category_slug}
              mainImageUrl={gallery[activeImageIndex] || "/images/demo/marantz-pm7000n.jpg"}
            />
          ) : (
            <>
              {/* Main Large Image Card with light-grey background */}
              <div className="relative w-full aspect-square bg-[#F3F4F6] rounded-2xl flex items-center justify-center p-8 overflow-hidden group">
                <Image
                  src={gallery[activeImageIndex] || "/images/demo/marantz-pm7000n.jpg"}
                  alt={product.name}
                  fill
                  unoptimized={
                    (gallery[activeImageIndex] || "").startsWith("data:") ||
                    (gallery[activeImageIndex] || "").startsWith("http")
                  }
                  priority
                  sizes="(max-width: 1024px) 100vw, 550px"
                  className="object-contain p-4 group-hover:scale-110 transition-transform duration-500 ease-out"
                />
              </div>

              {/* Row of 5 Thumbnails */}
              <div className="grid grid-cols-5 gap-3">
                {gallery.slice(0, 5).map((imgUrl, idx) => {
                  const isActive = activeImageIndex === idx;
                  return (
                    <button
                      key={idx}
                      onClick={() => setActiveImageIndex(idx)}
                      className={`relative aspect-square bg-[#F3F4F6] rounded-xl overflow-hidden p-1.5 transition-all ${
                        isActive ? "ring-1 ring-black" : "opacity-80 hover:opacity-100"
                      }`}
                      aria-label={`View thumbnail ${idx + 1}`}
                    >
                      <Image
                        src={imgUrl}
                        alt={`Thumbnail ${idx + 1}`}
                        fill
                        unoptimized={imgUrl.startsWith("data:") || imgUrl.startsWith("http")}
                        sizes="100px"
                        className="object-contain p-1"
                      />
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Right Column: Buy Box */}
        <div className="flex flex-col text-left space-y-5">
          {/* Brand */}
          {product.brand_name && (
            <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wider">
              {product.brand_name}
            </p>
          )}

          {/* Product Title */}
          <h1 className="text-2xl sm:text-3xl font-medium text-[#111111] leading-tight">
            {product.name}
          </h1>

          {/* Price row matching mockup */}
          <div className="flex items-center gap-3 pt-1">
            <span className="text-2xl sm:text-3xl font-semibold text-[#111111]">
              {formatINR(effectivePrice)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-sm text-[#9CA3AF] line-through font-normal">
                  {formatINR(product.price_mrp)}
                </span>
                <span className="text-xs font-semibold text-[#C2410C] bg-[#FFF7ED] px-2 py-0.5 rounded">
                  {discountPercent}% OFF
                </span>
              </>
            )}
          </div>

          {/* In Stock Indicator */}
          <div className="flex items-center gap-2 text-xs font-medium">
            <span
              className={`w-2 h-2 rounded-full ${
                inStock ? (isLowStock ? "bg-amber-500" : "bg-[#16A34A]") : "bg-red-500"
              }`}
            />
            <span className={inStock ? "text-[#16A34A]" : "text-red-600"}>
              {inStock
                ? isLowStock
                  ? `Only ${product.stock_qty} left in stock`
                  : "In Stock"
                : "Out of Stock"}
            </span>
          </div>

          {/* Short Description */}
          {product.short_description && (
            <p className="text-sm text-[#4B5563] leading-relaxed max-w-lg">
              {product.short_description}
            </p>
          )}

          {/* Quantity Stepper & Wishlist Row */}
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center border border-[#E5E7EB] rounded-full h-11 px-3 bg-white">
              <button
                onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                className="p-1 text-[#6B7280] hover:text-[#111111] transition-colors"
                aria-label="Decrease quantity"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-10 text-center text-sm font-medium text-[#111111]">
                {qty}
              </span>
              <button
                onClick={() => setQty((prev) => Math.min(10, prev + 1))}
                className="p-1 text-[#6B7280] hover:text-[#111111] transition-colors"
                aria-label="Increase quantity"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              onClick={() => {
                toggleWishlist(product.id);
                if (!isInWishlist) toast.success("Added to wishlist");
              }}
              className="p-2.5 rounded-full border border-[#E5E7EB] hover:border-[#111111] text-[#111111] transition-colors"
              aria-label={isInWishlist ? "Remove from wishlist" : "Add to wishlist"}
            >
              <Heart
                className={`w-4 h-4 transition-colors ${
                  isInWishlist ? "fill-[#111111] text-[#111111]" : "text-[#111111]"
                }`}
                strokeWidth={1.25}
              />
            </button>
          </div>

          {/* CTA Buttons */}
          <div className="space-y-3 pt-2">
            <button
              onClick={handleAddToCart}
              disabled={!inStock}
              className="w-full h-12 bg-[#111111] text-white hover:bg-[#222222] rounded-full text-sm font-medium inline-flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-50"
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.25} />
              <span>{inStock ? "Add to Cart" : "Out of Stock"}</span>
            </button>

            <button
              onClick={handleBuyNow}
              disabled={!inStock}
              className="w-full h-12 bg-white text-[#111111] hover:bg-[#F9FAFB] border border-[#111111] rounded-full text-sm font-medium inline-flex items-center justify-center transition-all active:scale-[0.99] disabled:opacity-50"
            >
              Buy Now
            </button>
          </div>

          {/* Delivery Availability Block */}
          <div className="pt-4 border-t border-[#E5E7EB]">
            <div className="flex items-center gap-2 text-xs font-medium text-[#111111] mb-2.5">
              <MapPin className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Check Delivery Availability</span>
            </div>
            <form onSubmit={handlePincodeCheck} className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                placeholder="Enter pincode"
                className="flex-1 h-10 px-4 rounded-xl border border-[#E5E7EB] text-xs text-[#111111] placeholder:text-[#9CA3AF] focus:border-[#111111] focus:outline-none"
              />
              <button
                type="submit"
                disabled={pinLoading}
                className="h-10 px-5 bg-[#111111] text-white rounded-xl text-xs font-medium hover:bg-[#222222] transition-colors disabled:opacity-50"
              >
                {pinLoading ? "Checking..." : "Check"}
              </button>
            </form>

            {pinResult && (
              <div
                className={`mt-2 flex items-center gap-1.5 text-xs ${
                  pinResult.serviceable ? "text-[#15803D]" : "text-[#B91C1C]"
                }`}
              >
                {pinResult.serviceable ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5" />
                )}
                <span>{pinResult.message}</span>
              </div>
            )}
          </div>

          {/* Feature 3: Will It Fill My Room? Instant Acoustic Coverage */}
          <div className="pt-2">
            <RoomFitCalculator
              productName={product.name}
              categorySlug={product.category_slug}
              subcategorySlug={product.subcategory_slug}
            />
          </div>

          {/* Interactive VIOLA Sound Lab Experiences */}
          <div className="pt-4 border-t border-[#EBE5DB] space-y-2.5">
            <span className="text-[10px] font-bold text-[#8C8270] uppercase tracking-wider block">
              Real-Life Audiophile Experiences
            </span>

            {/* If Turntable */}
            {product.category_slug === "turntables" && (
              <Link
                href={`/experience?tab=turntable&productId=${product.id}`}
                className="w-full p-3 rounded-2xl bg-[#181614] text-white flex items-center justify-between hover:bg-black transition-all border border-[#C9A227]/40 shadow-xs group"
              >
                <div className="flex items-center gap-2.5 text-xs font-semibold">
                  <Disc className="w-4 h-4 text-[#C9A227] group-hover:rotate-45 transition-transform" />
                  <span>Spin on Turntable Platter (Needle Drop)</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-[#C9A227] group-hover:translate-x-1 transition-transform" />
              </Link>
            )}

            {/* If Amplifier */}
            {product.category_slug === "amplifiers" && (
              <Link
                href={`/experience?tab=lab&amp=${product.id}`}
                className="w-full p-3 rounded-2xl bg-[#181614] text-white flex items-center justify-between hover:bg-black transition-all border border-[#C9A227]/40 shadow-xs group"
              >
                <div className="flex items-center gap-2.5 text-xs font-semibold">
                  <Radio className="w-4 h-4 text-[#C9A227]" />
                  <span>Audition Amp with Dual Analog VU Meters</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-[#C9A227] group-hover:translate-x-1 transition-transform" />
              </Link>
            )}

            {/* If Speakers or Subwoofers */}
            {(product.category_slug === "speakers" || product.category_slug === "subwoofers") && (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href={`/experience?tab=lab&speaker=${product.slug.includes("floor") ? "tower" : "bookshelf"}`}
                  className="p-2.5 rounded-xl bg-[#F9F7F3] hover:bg-white text-xs font-semibold text-[#181614] border border-[#EBE5DB] flex items-center justify-between transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 text-[#C9A227]" />
                    <span>Audition Lab</span>
                  </span>
                  <ArrowRight className="w-3 h-3 text-[#9CA3AF]" />
                </Link>
                <Link
                  href={`/experience?tab=room&speakerId=${product.id}`}
                  className="p-2.5 rounded-xl bg-[#F9F7F3] hover:bg-white text-xs font-semibold text-[#181614] border border-[#EBE5DB] flex items-center justify-between transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-[#C9A227]" />
                    <span>Room Sweet Spot</span>
                  </span>
                  <ArrowRight className="w-3 h-3 text-[#9CA3AF]" />
                </Link>
              </div>
            )}

            {/* Synergy Rig Builder on all gear */}
            <Link
              href={`/experience?tab=rig-builder&productId=${product.id}`}
              className="w-full p-2.5 rounded-xl bg-white hover:bg-[#F9F7F3] text-xs font-medium text-[#181614] border border-[#E5E7EB] flex items-center justify-between transition-colors"
            >
              <span className="flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-[#C9A227]" />
                <span>Pair in System Synergy Rig Builder</span>
              </span>
              <span className="text-[10px] text-[#C9A227] font-semibold">Test Compatibility →</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Underlined Tabs: Description | Specifications | Reviews */}
      <div className="border-b border-[#E5E7EB] mb-8">
        <div className="flex items-center gap-8 text-sm font-medium">
          <button
            onClick={() => setActiveTab("description")}
            className={`pb-3 border-b-2 transition-colors ${
              activeTab === "description"
                ? "border-[#111111] text-[#111111]"
                : "border-transparent text-[#6B7280] hover:text-[#111111]"
            }`}
          >
            Description
          </button>
          <button
            onClick={() => setActiveTab("specifications")}
            className={`pb-3 border-b-2 transition-colors ${
              activeTab === "specifications"
                ? "border-[#111111] text-[#111111]"
                : "border-transparent text-[#6B7280] hover:text-[#111111]"
            }`}
          >
            Specifications
          </button>
          <button
            onClick={() => setActiveTab("reviews")}
            className={`pb-3 border-b-2 transition-colors ${
              activeTab === "reviews"
                ? "border-[#111111] text-[#111111]"
                : "border-transparent text-[#6B7280] hover:text-[#111111]"
            }`}
          >
            Reviews
          </button>
        </div>
      </div>

      {/* Tab Contents */}
      <div className="mb-16">
        {activeTab === "description" && (
          <div className="prose max-w-none text-sm text-[#4B5563] leading-relaxed space-y-4">
            {product.description_html ? (
              <div dangerouslySetInnerHTML={{ __html: product.description_html }} />
            ) : (
              <p>
                {product.short_description ||
                  "Immerse yourself in exceptional acoustic engineering with VIOLA's curated audiophile collection."}
              </p>
            )}
          </div>
        )}

        {activeTab === "specifications" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-3 text-xs sm:text-sm">
            {/* Column 1 */}
            <div className="divide-y divide-[#E5E7EB]">
              {col1Specs.map((s, idx) => (
                <div key={idx} className="py-3 flex justify-between">
                  <span className="text-[#6B7280] font-normal">{s.key}</span>
                  <span className="text-[#111111] font-medium text-right">{s.value}</span>
                </div>
              ))}
            </div>

            {/* Column 2 */}
            <div className="divide-y divide-[#E5E7EB]">
              {col2Specs.map((s, idx) => (
                <div key={idx} className="py-3 flex justify-between">
                  <span className="text-[#6B7280] font-normal">{s.key}</span>
                  <span className="text-[#111111] font-medium text-right">{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "reviews" && (
          <div className="space-y-6">
            <div className="flex items-center gap-4 p-5 bg-[#F3F4F6] rounded-2xl">
              <div className="text-3xl font-bold text-[#111111]">4.9</div>
              <div>
                <div className="flex items-center gap-1 text-amber-500">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-500 text-amber-500" />
                  ))}
                </div>
                <p className="text-xs text-[#6B7280] mt-1">Based on 18 verified buyer reviews</p>
              </div>
            </div>

            {/* Sample Verified Reviews */}
            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-[#E5E7EB]">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-[#111111]">Arun R. (Verified Buyer)</span>
                  <span className="text-[11px] text-[#9CA3AF]">2 weeks ago</span>
                </div>
                <div className="flex items-center gap-1 text-amber-500 mb-2">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  ))}
                </div>
                <p className="text-xs text-[#4B5563] leading-relaxed">
                  Exceptional clarity and soundstage. Paired with my integrated amplifier, the detail retrieval in acoustic tracks is unmatched. VIOLA delivered within 3 days in Mumbai.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Auth Purchase Modal for non-logged in users */}
      <AuthPurchaseModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        nextUrl="/checkout"
      />
    </div>
  );
}
