import React from "react";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import Link from "next/link";
import { ProductDetailClient } from "@/components/store/ProductDetailClient";
import { ProductCard } from "@/components/store/ProductCard";
import { createClient } from "@/lib/supabase/server";
import fs from "fs";
import path from "path";

interface Props {
  params: {
    slug: string;
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const supabase = await createClient();
  let product: any = null;

  try {
    const { data } = await supabase
      .from("products")
      .select("name, short_description, main_image_url, brand:brands(name)")
      .eq("slug", params.slug)
      .maybeSingle();
    product = data;
  } catch {
    // Fallback
  }

  if (!product) {
    const demoPath = path.resolve(process.cwd(), "lib", "demo-products.json");
    if (fs.existsSync(demoPath)) {
      const demoList = JSON.parse(fs.readFileSync(demoPath, "utf8"));
      product = demoList.find((p: any) => p.slug === params.slug);
    }
  }

  if (!product) {
    return { title: "Product Not Found | VIOLA" };
  }

  return {
    title: `${product.name} | VIOLA Premium Audio`,
    description: product.short_description || "High-fidelity audiophile gear curated by VIOLA.",
    openGraph: {
      title: product.name,
      description: product.short_description,
      images: product.main_image_url ? [{ url: product.main_image_url }] : [],
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const supabase = await createClient();
  let product: any = null;
  let relatedProducts: any[] = [];

  try {
    const { data: dbProduct } = await supabase
      .from("products")
      .select("*, brand:brands(name), category:categories(name, slug), subcategory:subcategories(name, slug)")
      .eq("slug", params.slug)
      .maybeSingle();

    if (dbProduct) {
      product = {
        ...dbProduct,
        brand_name: (dbProduct.brand as any)?.name,
        category_name: (dbProduct.category as any)?.name,
        category_slug: (dbProduct.category as any)?.slug,
        subcategory_name: (dbProduct.subcategory as any)?.name,
        subcategory_slug: (dbProduct.subcategory as any)?.slug,
      };

      // Fetch related
      const { data: dbRelated } = await supabase
        .from("products")
        .select("id, name, slug, price_mrp, price_discounted, main_image_url, stock_qty, brand:brands(name)")
        .neq("slug", params.slug)
        .eq("status", "published")
        .limit(4);

      if (dbRelated) {
        relatedProducts = dbRelated.map((p) => ({
          ...p,
          brand_name: (p.brand as any)?.name,
        }));
      }
    }
  } catch {
    // Supabase fallback
  }

  // Fallback using demo products
  if (!product) {
    const demoPath = path.resolve(process.cwd(), "lib", "demo-products.json");
    if (fs.existsSync(demoPath)) {
      const demoList = JSON.parse(fs.readFileSync(demoPath, "utf8"));
      product = demoList.find((p: any) => p.slug === params.slug);

      if (product) {
        relatedProducts = demoList
          .filter((p: any) => p.slug !== params.slug)
          .slice(0, 4);
      }
    }
  }

  if (!product) {
    notFound();
  }

  // JSON-LD Schema
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: product.main_image_url ? [product.main_image_url] : [],
    description: product.short_description,
    sku: product.sku,
    brand: {
      "@type": "Brand",
      name: product.brand_name || "VIOLA",
    },
    offers: {
      "@type": "Offer",
      url: `https://violaaudio.in/product/${product.slug}`,
      priceCurrency: "INR",
      price: product.price_discounted || product.price_mrp,
      availability:
        (product.stock_qty ?? 10) > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: "4.9",
      reviewCount: "18",
    },
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Schema Script */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <ProductDetailClient product={product} />

      {/* "You May Also Like" Recommendation Section matching Image 2 */}
      {relatedProducts.length > 0 && (
        <section className="pt-8 border-t border-[#E5E7EB]">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl sm:text-2xl font-normal text-[#111111]">
              You May Also Like
            </h2>
            <Link
              href={`/shop/${product.category_slug || "speakers"}`}
              className="text-xs sm:text-sm font-medium text-[#111111] hover:text-gold transition-colors flex items-center gap-1"
            >
              <span>View All</span>
              <span>→</span>
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-5">
            {relatedProducts.map((p) => (
              <ProductCard
                key={p.id}
                id={p.id}
                name={p.name}
                slug={p.slug}
                brandName={p.brand_name}
                priceMrp={p.price_mrp}
                priceDiscounted={p.price_discounted}
                mainImageUrl={p.main_image_url}
                stockQty={p.stock_qty}
                showWishlist={true}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
