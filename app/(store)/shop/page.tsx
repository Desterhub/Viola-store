import React, { Suspense } from "react";
import { Metadata } from "next";
import { CatalogView } from "@/components/store/CatalogView";
import { NAVIGATION_CATEGORIES } from "@/lib/constants/navigation";
import { createClient } from "@/lib/supabase/server";
import fs from "fs";
import path from "path";

export const metadata: Metadata = {
  title: "Shop All Products | VIOLA Premium Audio",
  description: "Browse the complete collection of world-class audio gear curated by VIOLA.",
};

export default async function ShopAllPage() {
  const supabase = await createClient();
  let products: any[] = [];
  let brands: string[] = [];

  try {
    const { data: dbProducts } = await supabase
      .from("products")
      .select("id, name, slug, price_mrp, price_discounted, main_image_url, stock_qty, category_slug, subcategory_slug, brand:brands(name)")
      .eq("status", "published");

    if (dbProducts && dbProducts.length > 0) {
      products = dbProducts.map((p) => ({
        ...p,
        brand_name: (p.brand as any)?.name,
      }));
    }
  } catch {
    // Supabase query failed or not seeded
  }

  // Fallback to demo products
  if (products.length === 0) {
    const demoPath = path.resolve(process.cwd(), "lib", "demo-products.json");
    if (fs.existsSync(demoPath)) {
      products = JSON.parse(fs.readFileSync(demoPath, "utf8"));
    }
  }

  const brandsSet = new Set<string>();
  products.forEach((p) => {
    if (p.brand_name) brandsSet.add(p.brand_name);
  });
  brands = Array.from(brandsSet);

  const allSubcategories = NAVIGATION_CATEGORIES.flatMap((c) => c.subcategories);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <Suspense fallback={<div className="py-20 text-center text-sm text-[#6B7280]">Loading catalog...</div>}>
        <CatalogView
          title="All Audio Gear"
          description="From your first turntable to reference home theater sound, explore our curated portfolio."
          bannerImage="/images/hero.jpg"
          breadcrumb={[
            { label: "Home", href: "/" },
            { label: "Shop All" },
          ]}
          subcategories={allSubcategories.slice(0, 8)}
          initialProducts={products}
          availableBrands={brands}
          minPrice={10000}
          maxPrice={500000}
        />
      </Suspense>
    </div>
  );
}
