import React, { Suspense } from "react";
import { Metadata } from "next";
import { CatalogView } from "@/components/store/CatalogView";
import { getAllCatalogProducts } from "@/lib/catalog/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface Props {
  searchParams: {
    q?: string;
  };
}

export function generateMetadata({ searchParams }: Props): Metadata {
  const q = searchParams.q || "";
  return {
    title: q ? `Search: "${q}" | VIOLA Premium Audio` : "Search Products | VIOLA",
    description: `Search results for ${q} at VIOLA.`,
  };
}

export default async function SearchPage({ searchParams }: Props) {
  const query = searchParams.q?.trim() || "";
  let products: any[] = [];

  if (query) {
    const allProducts = await getAllCatalogProducts({ includeDrafts: false });
    const qLow = query.toLowerCase();
    products = allProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(qLow) ||
        (p.brand_name || "").toLowerCase().includes(qLow) ||
        (p.category_name || "").toLowerCase().includes(qLow) ||
        (p.short_description || "").toLowerCase().includes(qLow) ||
        (p.sku || "").toLowerCase().includes(qLow)
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-normal text-[#111111]">
          {query ? `Search results for "${query}"` : "Search Products"}
        </h1>
        <p className="text-xs text-[#6B7280] mt-1">
          {products.length} {products.length === 1 ? "match found" : "matches found"}
        </p>
      </div>

      <Suspense fallback={<div className="py-20 text-center text-sm text-[#6B7280]">Searching...</div>}>
        <CatalogView
          title={`Results for "${query}"`}
          breadcrumb={[
            { label: "Home", href: "/" },
            { label: "Search" },
          ]}
          initialProducts={products}
          minPrice={5000}
          maxPrice={1000000}
          isSearch={true}
        />
      </Suspense>
    </div>
  );
}
