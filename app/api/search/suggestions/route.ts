import { NextRequest, NextResponse } from "next/server";
import { getAllCatalogProducts } from "@/lib/catalog/server";
import { NAVIGATION_CATEGORIES } from "@/lib/constants/navigation";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() || "";

  if (!q) {
    return NextResponse.json({ products: [], brands: [], categories: [] });
  }

  const allProducts = await getAllCatalogProducts({ includeDrafts: false });
  const lowerQ = q.toLowerCase();

  const matchedProducts = allProducts
    .filter(
      (p) =>
        p.name.toLowerCase().includes(lowerQ) ||
        (p.brand_name || "").toLowerCase().includes(lowerQ) ||
        (p.category_name || "").toLowerCase().includes(lowerQ) ||
        (p.sku || "").toLowerCase().includes(lowerQ)
    )
    .slice(0, 5);

  const matchedBrands = Array.from(
    new Set(
      allProducts
        .filter((p) => (p.brand_name || "").toLowerCase().includes(lowerQ))
        .map((p) => p.brand_name!)
    )
  ).map((name) => ({
    name,
    slug: name.toLowerCase().replace(/[^\w\s-]/g, "").replace(/\s+/g, "-"),
  }));

  const matchedCategories = NAVIGATION_CATEGORIES.filter((c) =>
    c.name.toLowerCase().includes(lowerQ)
  ).map((c) => ({ name: c.name, slug: c.slug }));

  return NextResponse.json({
    products: matchedProducts,
    brands: matchedBrands,
    categories: matchedCategories,
  });
}
