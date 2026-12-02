import React from "react";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/ProductForm";
import { createAdminClient } from "@/lib/supabase/admin";
import { NAVIGATION_CATEGORIES } from "@/lib/constants/navigation";
import {
  getAllCatalogProducts,
  getCatalogProductByIdOrSlug,
} from "@/lib/catalog/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function EditProductPage({
  params,
}: {
  params: { id: string };
}) {
  const adminClient = createAdminClient();

  let product: any = await getCatalogProductByIdOrSlug(params.id, {
    includeDrafts: true,
  });

  if (!product) {
    notFound();
  }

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
      setTimeout(() => reject(new Error("Edit product metadata timeout")), 900)
    );

    const [catRes, brandRes] = await Promise.race([queryPromise, timeoutPromise]);

    if (catRes.data && catRes.data.length > 0) categories = catRes.data;
    if (brandRes.data && brandRes.data.length > 0) brands = brandRes.data;
  } catch {
    // Graceful fallback
  }

  // Merge all 9 NAVIGATION_CATEGORIES so newly added categories always appear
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

  // Merge all catalog brands so every brand in the catalog is selectable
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

  // Resolve matching category_id, subcategory_id & brand_id for pre-filling select dropdowns
  const matchedCat =
    categories.find((c) => c.id === product.category_id) ||
    categories.find((c) => c.slug === product.category_slug);

  const matchedSub =
    matchedCat?.subcategories?.find((s: any) => s.id === product.subcategory_id) ||
    matchedCat?.subcategories?.find((s: any) => s.slug === product.subcategory_slug) ||
    matchedCat?.subcategories?.[0];

  const matchedBrand =
    brands.find((b) => b.id === product.brand_id) ||
    brands.find(
      (b) =>
        b.slug === product.brand_slug ||
        b.name.toLowerCase() === (product.brand_name || "").toLowerCase()
    );

  // Normalize images array for CloudinaryUploader
  const normalizedImages =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : product.gallery_urls && product.gallery_urls.length > 0
      ? product.gallery_urls.map((url: string, idx: number) => ({
          id: `img-${idx}`,
          url,
          public_id: `catalog_${idx}`,
          is_main: url === product.main_image_url || idx === 0,
          sort_order: idx,
        }))
      : product.main_image_url
      ? [
          {
            id: "img-0",
            url: product.main_image_url,
            public_id: "catalog_0",
            is_main: true,
            sort_order: 0,
          },
        ]
      : [];

  const hydratedInitialData = {
    ...product,
    category_id: matchedCat?.id || product.category_id || "",
    subcategory_id: matchedSub?.id || product.subcategory_id || "",
    brand_id: matchedBrand?.id || product.brand_id || "",
    images: normalizedImages,
  };

  return (
    <ProductForm
      initialData={hydratedInitialData}
      categories={categories}
      brands={brands}
      isEdit={true}
    />
  );
}
