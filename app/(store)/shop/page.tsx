import React, { Suspense } from "react";
import { Metadata } from "next";
import { CatalogView } from "@/components/store/CatalogView";
import { NAVIGATION_CATEGORIES } from "@/lib/constants/navigation";
import { getAllCatalogProducts } from "@/lib/catalog/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Shop All Products | VIOLA Premium Audio",
  description: "Browse the complete collection of world-class audio gear curated by VIOLA.",
};

export default async function ShopAllPage() {
  const products = await getAllCatalogProducts({ includeDrafts: false });

  const brandsSet = new Set<string>();
  let maxComputedPrice = 500000;
  products.forEach((p) => {
    if (p.brand_name) brandsSet.add(p.brand_name);
    const effective = p.price_discounted || p.price_mrp || 0;
    if (effective > maxComputedPrice) maxComputedPrice = effective;
  });
  const brands = Array.from(brandsSet);

  const allSubcategories = NAVIGATION_CATEGORIES.flatMap((c) => c.subcategories);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <Suspense fallback={<div className="py-20 text-center text-sm text-[#6B7280]">Loading catalog...</div>}>
        <CatalogView
          title="All Audio & AV Gear"
          description="From 4K home cinema projectors and audiophile speakers to custom smart automation and interconnects."
          bannerImage="/images/hero.jpg"
          breadcrumb={[
            { label: "Home", href: "/" },
            { label: "Shop All" },
          ]}
          subcategories={allSubcategories.slice(0, 10)}
          initialProducts={products}
          availableBrands={brands}
          minPrice={5000}
          maxPrice={Math.ceil(maxComputedPrice / 50000) * 50000}
        />
      </Suspense>
    </div>
  );
}
