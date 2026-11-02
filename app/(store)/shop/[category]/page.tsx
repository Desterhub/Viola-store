import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { CatalogView } from "@/components/store/CatalogView";
import { NAVIGATION_CATEGORIES } from "@/lib/constants/navigation";
import { createClient } from "@/lib/supabase/server";
import fs from "fs";
import path from "path";

interface Props {
  params: {
    category: string;
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const categoryConfig = NAVIGATION_CATEGORIES.find(
    (c) => c.slug.toLowerCase() === params.category.toLowerCase()
  );
  const title = categoryConfig ? categoryConfig.name : params.category;
  return {
    title: `${title} | VIOLA Premium Audio`,
    description: `Explore our collection of high-fidelity ${title.toLowerCase()} from the world's most renowned audio brands.`,
  };
}

export default async function CategoryPage({ params }: Props) {
  const categoryConfig = NAVIGATION_CATEGORIES.find(
    (c) => c.slug.toLowerCase() === params.category.toLowerCase()
  );

  if (!categoryConfig) {
    notFound();
  }

  const supabase = await createClient();
  let products: any[] = [];
  let brands: string[] = [];

  try {
    const { data: dbProducts } = await supabase
      .from("products")
      .select("id, name, slug, price_mrp, price_discounted, main_image_url, stock_qty, category_slug, subcategory_slug, brand:brands(name)")
      .eq("category_slug", params.category)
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

  // Fallback using demo products
  if (products.length === 0) {
    const demoPath = path.resolve(process.cwd(), "lib", "demo-products.json");
    if (fs.existsSync(demoPath)) {
      const allDemo = JSON.parse(fs.readFileSync(demoPath, "utf8"));
      // Filter by category or fallback to audiophile products
      const matched = allDemo.filter(
        (p: any) => p.category_slug === params.category
      );
      products = matched.length > 0 ? matched : allDemo.slice(0, 9);
    }
  }

  const brandsSet = new Set<string>();
  products.forEach((p) => {
    if (p.brand_name) brandsSet.add(p.brand_name);
  });
  brands = Array.from(brandsSet);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <Suspense fallback={<div className="py-20 text-center text-sm text-[#6B7280]">Loading products...</div>}>
        <CatalogView
          title={categoryConfig.name}
          description={`Explore our range of premium ${categoryConfig.name.toLowerCase()} for every listening space.`}
          bannerImage="/images/hero.jpg"
          breadcrumb={[
            { label: "Home", href: "/" },
            { label: categoryConfig.name },
          ]}
          categorySlug={categoryConfig.slug}
          subcategories={categoryConfig.subcategories}
          initialProducts={products}
          availableBrands={brands}
          minPrice={10000}
          maxPrice={500000}
        />
      </Suspense>
    </div>
  );
}
