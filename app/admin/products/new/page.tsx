import React from "react";
import { ProductForm } from "@/components/admin/ProductForm";
import { createAdminClient } from "@/lib/supabase/admin";
import { NAVIGATION_CATEGORIES } from "@/lib/constants/navigation";
import { getAllCatalogProducts } from "@/lib/catalog/server";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const adminClient = createAdminClient();

  let categories: any[] = [];
  let brands: any[] = [];

  try {
    const queryPromise = Promise.all([
      adminClient
        .from("categories")
        .select("id, name, slug, subcategories(id, name, slug)")
        .eq("is_active", true)
        .order("sort_order"),
      adminClient.from("brands").select("id, name, slug").order("name"),
    ]);

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("New product metadata timeout")), 900)
    );

    const [catRes, brandRes] = await Promise.race([queryPromise, timeoutPromise]);

    if (catRes.data && catRes.data.length > 0) categories = catRes.data;
    if (brandRes.data && brandRes.data.length > 0) brands = brandRes.data;
  } catch {
    // Graceful fallback
  }

  // Merge all 9 NAVIGATION_CATEGORIES
  const existingCatSlugs = new Set(categories.map((c) => c.slug));
  NAVIGATION_CATEGORIES.forEach((c, i) => {
    if (!existingCatSlugs.has(c.slug)) {
      categories.push({
        id: `cat-00${i + 1}`,
        name: c.name,
        slug: c.slug,
        subcategories: c.subcategories.map((s, j) => ({
          id: `sub-${i + 1}-00${j + 1}`,
          name: s.name,
          slug: s.slug,
        })),
      });
    }
  });

  // Ensure all curated catalog brands are selectable
  const allProducts = await getAllCatalogProducts({ includeDrafts: true });
  const brandSlugSet = new Set(brands.map((b) => b.slug?.toLowerCase()));
  allProducts.forEach((p, idx) => {
    if (p.brand_name) {
      const slug =
        p.brand_slug ||
        p.brand_name
          .toLowerCase()
          .replace(/[^\w\s-]/g, "")
          .replace(/\s+/g, "-");
      if (!brandSlugSet.has(slug)) {
        brandSlugSet.add(slug);
        brands.push({
          id: `b-cat-${idx + 1}`,
          name: p.brand_name,
          slug,
        });
      }
    }
  });
  brands.sort((a, b) => a.name.localeCompare(b.name));

  return <ProductForm categories={categories} brands={brands} />;
}
