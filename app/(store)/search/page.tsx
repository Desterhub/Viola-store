import React, { Suspense } from "react";
import { Metadata } from "next";
import { CatalogView } from "@/components/store/CatalogView";
import { createClient } from "@/lib/supabase/server";
import fs from "fs";
import path from "path";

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
  const supabase = await createClient();
  let products: any[] = [];

  if (query) {
    try {
      const { data: dbProducts } = await supabase
        .from("products")
        .select("id, name, slug, price_mrp, price_discounted, main_image_url, stock_qty, category_slug, subcategory_slug, brand:brands(name)")
        .or(`name.ilike.%${query}%,short_description.ilike.%${query}%`)
        .eq("status", "published");

      if (dbProducts && dbProducts.length > 0) {
        products = dbProducts.map((p) => ({
          ...p,
          brand_name: (p.brand as any)?.name,
        }));
      }
    } catch {
      // Supabase fallback
    }

    if (products.length === 0) {
      const demoPath = path.resolve(process.cwd(), "lib", "demo-products.json");
      if (fs.existsSync(demoPath)) {
        const allDemo = JSON.parse(fs.readFileSync(demoPath, "utf8"));
        const qLow = query.toLowerCase();
        products = allDemo.filter(
          (p: any) =>
            p.name.toLowerCase().includes(qLow) ||
            p.brand_name.toLowerCase().includes(qLow) ||
            p.short_description?.toLowerCase().includes(qLow)
        );
      }
    }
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
          isSearch={true}
        />
      </Suspense>
    </div>
  );
}
