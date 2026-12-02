import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { CatalogView } from "@/components/store/CatalogView";
import { NAVIGATION_CATEGORIES } from "@/lib/constants/navigation";
import { getAllCatalogProducts } from "@/lib/catalog/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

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

  const allProducts = await getAllCatalogProducts({ includeDrafts: false });
  const products = allProducts.filter(
    (p) => p.category_slug?.toLowerCase() === categoryConfig.slug.toLowerCase()
  );

  const brandsSet = new Set<string>();
  let maxComputedPrice = 500000;
  products.forEach((p) => {
    if (p.brand_name) brandsSet.add(p.brand_name);
    const effective = p.price_discounted || p.price_mrp || 0;
    if (effective > maxComputedPrice) maxComputedPrice = effective;
  });
  const brands = Array.from(brandsSet);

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
          minPrice={5000}
          maxPrice={Math.ceil(maxComputedPrice / 50000) * 50000}
        />
      </Suspense>
    </div>
  );
}
