import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseCircuitOpen, withTimeout } from "@/lib/supabase/fetch";
import fs from "fs";
import path from "path";

export interface CatalogProduct {
  id: string;
  name: string;
  slug: string;
  sku?: string;
  brand_name?: string;
  brand_slug?: string;
  brand_id?: string | null;
  category_slug?: string;
  category_name?: string;
  category_id?: string | null;
  subcategory_slug?: string;
  subcategory_name?: string;
  subcategory_id?: string | null;
  price_mrp: number;
  price_discounted?: number | null;
  stock_qty: number;
  low_stock_threshold?: number;
  status: "draft" | "published";
  is_featured?: boolean;
  short_description?: string;
  description_html?: string;
  specs?: Array<{ key: string; value: string }>;
  main_image_url?: string | null;
  gallery_urls?: string[];
  images?: Array<{ id?: string; url: string; public_id?: string; is_main?: boolean; sort_order?: number }>;
  created_at?: string;
  _deleted?: boolean;
}

export function loadStaticDemoCatalog(): CatalogProduct[] {
  try {
    const demoPath = path.resolve(process.cwd(), "lib", "demo-products.json");
    if (fs.existsSync(demoPath)) {
      const raw = JSON.parse(fs.readFileSync(demoPath, "utf8"));
      if (Array.isArray(raw)) return raw;
    }
  } catch {
    // Fallback
  }
  return [];
}

/**
 * Unified server-side product catalog reader.
 * Merges:
 *  1) Live Supabase `products` rows
 *  2) Admin-created fallback custom products (`settings.key = 'catalog_custom_products'`)
 *  3) Built-in static catalog (`lib/demo-products.json`)
 *  4) Admin live overrides (`settings.key = 'catalog_product_overrides'`) for price, photo, stock, title, specs, etc.
 */
const loadCatalogCached = cache(async (includeDrafts: boolean): Promise<CatalogProduct[]> => {
  let dbRows: CatalogProduct[] = [];
  let customProducts: CatalogProduct[] = [];
  let overrides: Record<string, Partial<CatalogProduct>> = {};

  if (!isSupabaseCircuitOpen()) {
    try {
      const adminClient = createAdminClient();

      const [productsRes, overridesRes, customRes] = await withTimeout(
        Promise.all([
          adminClient
            .from("products")
            .select(
              "*, brand:brands(id, name, slug), category:categories(id, name, slug), subcategory:subcategories(id, name, slug), images:product_images(*)"
            )
            .order("created_at", { ascending: false }),
          adminClient
            .from("settings")
            .select("*")
            .eq("key", "catalog_product_overrides")
            .maybeSingle(),
          adminClient
            .from("settings")
            .select("*")
            .eq("key", "catalog_custom_products")
            .maybeSingle(),
        ]),
        4000,
        "Catalog fetch timeout"
      );

    if (productsRes.data && Array.isArray(productsRes.data)) {
      dbRows = productsRes.data.map((p: any) => {
        const sortedImgs = Array.isArray(p.images)
          ? [...p.images].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
          : [];
        const gallery = sortedImgs.map((i: any) => i.url).filter(Boolean);
        return {
          ...p,
          brand_name: p.brand?.name || p.brand_name || "VIOLA",
          brand_slug: p.brand?.slug || p.brand_slug,
          category_name: p.category?.name || p.category_name,
          category_slug: p.category?.slug || p.category_slug,
          subcategory_name: p.subcategory?.name || p.subcategory_name,
          subcategory_slug: p.subcategory?.slug || p.subcategory_slug,
          gallery_urls:
            gallery.length > 0
              ? gallery
              : p.main_image_url
              ? [p.main_image_url]
              : [],
        };
      });
    }

    if (overridesRes.data) {
      const val = (overridesRes.data as any).value || (overridesRes.data as any).jsonb;
      if (val && typeof val === "object") {
        overrides = val;
      }
    }

    if (customRes.data) {
      const val = (customRes.data as any).value || (customRes.data as any).jsonb;
      if (Array.isArray(val)) {
        customProducts = val;
      }
    }
    } catch {
      // Graceful fallback if DB is unreachable
    }
  }

  const staticCatalog = loadStaticDemoCatalog();

  // Merge without duplicates (priority: DB rows -> Admin custom products -> Static catalog)
  const mergedMap = new Map<string, CatalogProduct>();
  const slugSet = new Set<string>();

  for (const item of [...dbRows, ...customProducts, ...staticCatalog]) {
    if (!item || (!item.id && !item.slug)) continue;
    const key = item.id || item.slug;
    if (mergedMap.has(key) || (item.slug && slugSet.has(item.slug))) {
      continue;
    }

    const override =
      overrides[item.id] || (item.slug ? overrides[item.slug] : undefined) || {};

    const finalProduct: CatalogProduct = {
      ...item,
      ...override,
      // Ensure gallery syncs if override updated main_image_url
      gallery_urls:
        override.gallery_urls && override.gallery_urls.length > 0
          ? override.gallery_urls
          : override.main_image_url
          ? [override.main_image_url, ...(item.gallery_urls || []).slice(1)]
          : item.gallery_urls && item.gallery_urls.length > 0
          ? item.gallery_urls
          : item.main_image_url
          ? [item.main_image_url]
          : [],
    };

    if (finalProduct._deleted) continue;
    if (!includeDrafts && finalProduct.status !== "published") continue;

    mergedMap.set(key, finalProduct);
    if (finalProduct.slug) slugSet.add(finalProduct.slug);
  }

  return Array.from(mergedMap.values());
});

export async function getAllCatalogProducts(options?: {
  includeDrafts?: boolean;
}): Promise<CatalogProduct[]> {
  return loadCatalogCached(options?.includeDrafts ?? false);
}

export async function getCatalogProductByIdOrSlug(
  idOrSlug: string,
  options?: { includeDrafts?: boolean }
): Promise<CatalogProduct | null> {
  const all = await getAllCatalogProducts({
    includeDrafts: options?.includeDrafts ?? true,
  });
  return (
    all.find((p) => p.id === idOrSlug || p.slug === idOrSlug) || null
  );
}
