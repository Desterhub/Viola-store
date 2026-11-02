import React from "react";
import Link from "next/link";
import Image from "next/image";
import fs from "fs";
import path from "path";
import { ArrowRight, Package, Tag, Users, Truck } from "lucide-react";
import { PillButton } from "@/components/common/PillButton";
import { ProductCard } from "@/components/store/ProductCard";
import { getAudioCategoryIcon } from "@/components/common/AudioIcons";
import { createClient } from "@/lib/supabase/server";

// Fallback monochrome brands matching Image 1
const HOME_BRANDS = [
  { name: "B&O", slug: "bang-olufsen", logo_url: null },
  { name: "KEF", slug: "kef", logo_url: null },
  { name: "Marantz", slug: "marantz", logo_url: null },
  { name: "Denon", slug: "denon", logo_url: null },
  { name: "Sony", slug: "sony", logo_url: null },
  { name: "Technics", slug: "technics", logo_url: null },
  { name: "Audio-Technica", slug: "audio-technica", logo_url: null },
  { name: "JBL", slug: "jbl", logo_url: null },
  { name: "Yamaha", slug: "yamaha", logo_url: null },
  { name: "Klipsch", slug: "klipsch", logo_url: null },
  { name: "Pro-Ject", slug: "pro-ject", logo_url: null },
];

const CATEGORIES_DATA = [
  { name: "Amplifiers", slug: "amplifiers", icon_key: "amplifier", isFirst: true },
  { name: "Turntables", slug: "turntables", icon_key: "turntable", isFirst: false },
  { name: "Speakers", slug: "speakers", icon_key: "speaker", isFirst: false },
  { name: "Woofers", slug: "woofers", icon_key: "woofer", isFirst: false },
  { name: "Subwoofers", slug: "subwoofers", icon_key: "subwoofer", isFirst: false },
];

export default async function HomePage() {
  const supabase = await createClient();

  let featuredProducts: any[] = [];
  let brandsList = HOME_BRANDS;
  let heroBannerImage = "/images/hero.jpg";
  let lifestyleImage = "/images/lifestyle.jpg";

  try {
    // 1. Fetch brands
    const { data: dbBrands } = await supabase
      .from("brands")
      .select("name, slug, logo_url")
      .eq("show_on_home", true)
      .order("sort_order");
    if (dbBrands && dbBrands.length > 0) {
      brandsList = dbBrands;
    }

    // 2. Fetch featured products
    const { data: dbProducts } = await supabase
      .from("products")
      .select("id, name, slug, price_mrp, price_discounted, main_image_url, stock_qty, brand:brands(name)")
      .eq("status", "published")
      .eq("is_featured", true)
      .limit(8);

    if (dbProducts && dbProducts.length > 0) {
      featuredProducts = dbProducts.map((p) => ({
        ...p,
        brand_name: (p.brand as any)?.name,
      }));
    } else {
      // Check local demo seed if db has not yet been seeded
      const demoPath = path.resolve(process.cwd(), "lib", "demo-products.json");
      if (fs.existsSync(demoPath)) {
        const fileContent = fs.readFileSync(demoPath, "utf8");
        featuredProducts = JSON.parse(fileContent);
      }
    }

    // 3. Fetch hero & lifestyle banner images from site_content
    const { data: heroContent } = await supabase
      .from("site_content")
      .select("content")
      .eq("key", "hero")
      .maybeSingle();

    if (heroContent?.content?.banner_image) {
      heroBannerImage = heroContent.content.banner_image;
    }

    const { data: splitContent } = await supabase
      .from("site_content")
      .select("content")
      .eq("key", "split_section")
      .maybeSingle();

    if (splitContent?.content?.lifestyle_image) {
      lifestyleImage = splitContent.content.lifestyle_image;
    }
  } catch {
    // Graceful offline fallback
    const demoPath = path.resolve(process.cwd(), "lib", "demo-products.json");
    if (fs.existsSync(demoPath)) {
      try {
        const fileContent = fs.readFileSync(demoPath, "utf8");
        featuredProducts = JSON.parse(fileContent);
      } catch {}
    }
  }

  return (
    <div className="space-y-8 sm:space-y-11 pb-16">
      {/* 4. HERO SECTION - Full-width, rounded bottom corners (24px) only */}
      <section className="w-full relative overflow-hidden bg-[#0A0A0A] rounded-b-[24px]">
        {/* Background Image with dark left-to-right gradient overlay */}
        <div className="absolute inset-0 z-0">
          <Image
            src={heroBannerImage}
            alt="Audio speaker grille and woofer cone texture"
            fill
            priority
            sizes="100vw"
            className="object-cover object-right-center opacity-70"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to right, rgba(10, 10, 10, 0.95) 0%, rgba(10, 10, 10, 0.75) 45%, rgba(10, 10, 10, 0.25) 100%)",
            }}
          />
        </div>

        {/* Content container aligned with 1280px container */}
        <div className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-6 h-[400px] md:h-[320px] lg:h-[340px] flex flex-col justify-between py-6 sm:py-7">
          {/* Top text block: Headline max-width ~40% wrapping to 3 lines */}
          <div className="max-w-xl md:max-w-[42%] pt-2">
            <h1
              className="text-white uppercase font-light tracking-[0.12em] leading-[1.15]"
              style={{
                fontFamily: "var(--font-poppins)",
                fontSize: "clamp(26px, 2.8vw, 42px)",
                fontWeight: 300,
              }}
            >
              Sound
              <br />
              That Lives
              <br />
              With You
            </h1>

            {/* Short gold divider: 40px, 2px */}
            <div className="w-[40px] h-[2px] bg-gold rounded-full my-2.5" />

            <p className="text-[13px] sm:text-[14px] text-white/80 font-normal tracking-wide">
              Premium Audio. For a More Meaningful Everyday.
            </p>
          </div>

          {/* Bottom of hero: ONE single row, no wrapping */}
          <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-4">
            {/* Brand logos / text on left */}
            <div className="flex items-center gap-6 sm:gap-8 overflow-x-auto no-scrollbar py-1">
              {brandsList.map((brand) => (
                <div key={brand.slug} className="shrink-0 flex items-center">
                  {brand.logo_url ? (
                    <Image
                      src={brand.logo_url}
                      alt={brand.name}
                      width={80}
                      height={20}
                      className="h-[18px] sm:h-[20px] w-auto object-contain grayscale brightness-0 invert opacity-90 hover:opacity-100 transition-opacity"
                    />
                  ) : (
                    <span className="text-[12px] sm:text-[13px] font-medium uppercase tracking-[0.08em] text-white/90 hover:text-white transition-colors whitespace-nowrap">
                      {brand.name}
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* White pill "View all Brands →" on far right */}
            <div className="shrink-0 pl-2">
              <Link href="/brands">
                <button className="h-8 px-4 bg-white text-[#111111] hover:bg-[#F3F4F6] rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap">
                  <span>View all Brands</span>
                  <span className="text-sm">→</span>
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. SHOP BY CATEGORY - 5 equal short & wide tiles */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="section-heading-wrapper mb-6">
          <h2 className="text-[24px] font-medium text-[#111111] tracking-tight text-center">
            Shop by Category
          </h2>
          <div className="w-[40px] h-[2px] bg-gold rounded-full mt-2" />
        </div>

        {/* 5 equal tiles, 110-130px height, ~54px thin icons */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {CATEGORIES_DATA.map((cat) => (
            <Link
              key={cat.slug}
              href={`/shop/${cat.slug}`}
              className={`group bg-[#F3F4F6] rounded-2xl h-[118px] sm:h-[126px] p-4 flex flex-col items-center justify-center text-center transition-all duration-200 hover:border-gold hover:shadow-subtle ${
                cat.isFirst ? "border border-gold" : "border border-transparent"
              }`}
            >
              <div className="text-[#111111] group-hover:scale-105 transition-transform duration-200 mb-2">
                {getAudioCategoryIcon(cat.icon_key, "w-[50px] h-[50px]")}
              </div>
              <span className="text-[14px] sm:text-[15px] font-normal text-[#111111] tracking-tight">
                {cat.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 6. FEATURED PRODUCTS */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="relative flex items-center justify-center mb-6">
          <div className="section-heading-wrapper">
            <h2 className="text-[24px] font-medium text-[#111111] tracking-tight text-center">
              Featured Products
            </h2>
            <div className="w-[40px] h-[2px] bg-gold rounded-full mt-2" />
          </div>

          <Link
            href="/shop"
            className="absolute right-0 top-2 text-xs font-medium text-[#111111] hover:text-gold flex items-center gap-1 transition-colors"
          >
            <span>View All</span>
            <span className="text-sm">→</span>
          </Link>
        </div>

        {/* 4 per row desktop, 2 on mobile */}
        {featuredProducts.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {featuredProducts.map((p) => (
              <ProductCard
                key={p.id || p.sku}
                id={p.id || p.sku}
                name={p.name}
                slug={p.slug}
                brandName={p.brand_name || p.brand?.name}
                priceMrp={p.price_mrp}
                priceDiscounted={p.price_discounted}
                mainImageUrl={p.main_image_url}
                stockQty={p.stock_qty || 10}
                showWishlist={false}
              />
            ))}
          </div>
        ) : (
          <div className="bg-[#F3F4F6] rounded-2xl p-6 text-center border border-dashed border-[#D1D5DB] max-w-md mx-auto space-y-2">
            <p className="text-xs font-medium text-[#111111]">
              No featured products yet
            </p>
            <p className="text-[11px] text-[#6B7280]">
              Add products in the admin panel or run <code className="bg-white px-1.5 py-0.5 rounded text-[10px]">npm run seed</code> to populate demo audio gear.
            </p>
          </div>
        )}
      </section>

      {/* 7. SPLIT SECTION - Wide short 4:1 lifestyle image taking ~56% width, text on right */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row items-center gap-6 lg:gap-10">
          {/* Left Wide short image: ~57% container width */}
          <div className="w-full md:w-[57%]">
            <div className="relative aspect-[16/10] md:aspect-[4/1.2] rounded-2xl overflow-hidden bg-[#F3F4F6]">
              <Image
                src={lifestyleImage}
                alt="Matte blue bookshelf speakers in bright modern room"
                fill
                sizes="(max-width: 768px) 100vw, 720px"
                className="object-cover object-center"
              />
            </div>
          </div>

          {/* Right text block: vertically centered */}
          <div className="w-full md:w-[43%] space-y-3.5">
            <h2 className="text-[26px] sm:text-[30px] font-semibold text-[#111111] leading-tight tracking-tight">
              Smarter, Simpler Sound
            </h2>
            <p className="text-[13px] sm:text-[14px] text-[#6B7280] leading-relaxed max-w-[420px]">
              From your first turntable to a complete home audio setup, VIOLA brings
              you the world’s finest audio brands, curated for a richer listening
              experience.
            </p>
            <div className="pt-1">
              <Link href="/shop">
                <button className="h-10 px-6 bg-[#111111] text-white hover:bg-[#222222] rounded-full text-xs font-medium inline-flex items-center gap-2 transition-all">
                  <span>Explore</span>
                  <span className="text-sm">→</span>
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 8. STATS ROW - Sits directly on white, 4 items separated by thin vertical dividers */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-2">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-0 md:divide-x divide-[#E5E7EB] py-4">
          {/* Stat 1: 500+ / Products */}
          <div className="flex items-center justify-start md:justify-center gap-3.5 px-3">
            <Package className="w-9 h-9 text-[#111111] shrink-0" strokeWidth={1.25} />
            <div className="flex flex-col">
              <span className="text-[22px] font-semibold text-[#111111] leading-tight">
                500+
              </span>
              <span className="text-[14px] text-[#6B7280]">Products</span>
            </div>
          </div>

          {/* Stat 2: 50+ / Brands */}
          <div className="flex items-center justify-start md:justify-center gap-3.5 px-3">
            <Tag className="w-9 h-9 text-[#111111] shrink-0" strokeWidth={1.25} />
            <div className="flex flex-col">
              <span className="text-[22px] font-semibold text-[#111111] leading-tight">
                50+
              </span>
              <span className="text-[14px] text-[#6B7280]">Brands</span>
            </div>
          </div>

          {/* Stat 3: 10,000+ / Happy Customers */}
          <div className="flex items-center justify-start md:justify-center gap-3.5 px-3">
            <Users className="w-9 h-9 text-[#111111] shrink-0" strokeWidth={1.25} />
            <div className="flex flex-col">
              <span className="text-[22px] font-semibold text-[#111111] leading-tight">
                10,000+
              </span>
              <span className="text-[14px] text-[#6B7280]">Happy Customers</span>
            </div>
          </div>

          {/* Stat 4: Pan-India / Delivery */}
          <div className="flex items-center justify-start md:justify-center gap-3.5 px-3">
            <Truck className="w-9 h-9 text-[#111111] shrink-0" strokeWidth={1.25} />
            <div className="flex flex-col">
              <span className="text-[22px] font-semibold text-[#111111] leading-tight">
                Pan-India
              </span>
              <span className="text-[14px] text-[#6B7280]">Delivery</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
