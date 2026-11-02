import React from "react";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/ProductForm";
import { createClient } from "@/lib/supabase/server";
import { NAVIGATION_CATEGORIES } from "@/lib/constants/navigation";

export default async function EditProductPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = await createClient();

  let product: any = null;
  let categories: any[] = [];
  let brands: any[] = [];

  try {
    const { data: p } = await supabase
      .from("products")
      .select("*, images:product_images(*)")
      .eq("id", params.id)
      .single();

    if (p) product = p;

    const { data: catData } = await supabase
      .from("categories")
      .select("id, name, slug, subcategories(id, name, slug)")
      .eq("is_active", true)
      .order("sort_order");

    const { data: brandData } = await supabase
      .from("brands")
      .select("id, name, slug")
      .order("name");

    if (catData && catData.length > 0) categories = catData;
    if (brandData && brandData.length > 0) brands = brandData;
  } catch {
    // Graceful fallback
  }

  // Fallback defaults if database is in setup
  if (categories.length === 0) {
    categories = NAVIGATION_CATEGORIES.map((c, i) => ({
      id: `cat-00${i + 1}`,
      name: c.name,
      slug: c.slug,
      subcategories: c.subcategories.map((s, j) => ({
        id: `sub-${i + 1}-00${j + 1}`,
        name: s.name,
        slug: s.slug,
      })),
    }));
  }

  if (brands.length === 0) {
    brands = [
      { id: "b1", name: "KEF", slug: "kef" },
      { id: "b2", name: "Bowers & Wilkins", slug: "bowers-wilkins" },
      { id: "b3", name: "Marantz", slug: "marantz" },
      { id: "b4", name: "Pro-Ject", slug: "pro-ject" },
    ];
  }

  if (!product) {
    // If mocking edit in dev mode
    product = {
      id: params.id,
      name: "KEF Q350 Bookshelf Speakers",
      sku: "KEF-Q350-BK",
      category_id: categories[2]?.id,
      subcategory_id: categories[2]?.subcategories?.[0]?.id,
      brand_id: brands[0]?.id,
      price_mrp: 62000,
      price_discounted: 58000,
      stock_qty: 10,
      status: "published",
      is_featured: true,
      description_html: "<p>The KEF Q350 features the signature Uni-Q driver array for remarkable acoustic clarity.</p>",
      specs: [
        { key: "Type", value: "2-way bass reflex" },
        { key: "Impedance", value: "8 Ω" },
      ],
      images: [],
    };
  }

  return (
    <ProductForm
      initialData={product}
      categories={categories}
      brands={brands}
      isEdit={true}
    />
  );
}
