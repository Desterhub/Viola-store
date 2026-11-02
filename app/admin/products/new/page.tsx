import React from "react";
import { ProductForm } from "@/components/admin/ProductForm";
import { createClient } from "@/lib/supabase/server";

// Fallback categories & brands if database is not yet connected
import { NAVIGATION_CATEGORIES } from "@/lib/constants/navigation";

export default async function NewProductPage() {
  const supabase = await createClient();

  let categories: any[] = [];
  let brands: any[] = [];

  try {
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
    // Fallback for initial development before database migration run
  }

  // Fallback defaults matching schema seed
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
      { id: "b5", name: "Klipsch", slug: "klipsch" },
      { id: "b6", name: "Denon", slug: "denon" },
      { id: "b7", name: "Sony", slug: "sony" },
    ];
  }

  return <ProductForm categories={categories} brands={brands} />;
}
