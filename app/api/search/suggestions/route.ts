import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import fs from "fs";
import path from "path";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() || "";

  if (!q) {
    return NextResponse.json({ products: [], brands: [], categories: [] });
  }

  const supabase = await createClient();

  try {
    const { data: dbProducts } = await supabase
      .from("products")
      .select("id, name, slug, price_mrp, price_discounted, main_image_url, brand:brands(name)")
      .ilike("name", `%${q}%`)
      .eq("status", "published")
      .limit(5);

    const { data: dbBrands } = await supabase
      .from("brands")
      .select("id, name, slug")
      .ilike("name", `%${q}%`)
      .limit(3);

    const { data: dbCategories } = await supabase
      .from("categories")
      .select("id, name, slug")
      .ilike("name", `%${q}%`)
      .limit(3);

    if (dbProducts && dbProducts.length > 0) {
      return NextResponse.json({
        products: dbProducts,
        brands: dbBrands || [],
        categories: dbCategories || [],
      });
    }
  } catch {
    // Fall back to demo data
  }

  // Fallback using demo products
  const demoPath = path.resolve(process.cwd(), "lib", "demo-products.json");
  let demoProducts: any[] = [];
  if (fs.existsSync(demoPath)) {
    demoProducts = JSON.parse(fs.readFileSync(demoPath, "utf8"));
  }

  const lowerQ = q.toLowerCase();
  const matchedProducts = demoProducts
    .filter(
      (p) =>
        p.name.toLowerCase().includes(lowerQ) ||
        p.brand_name.toLowerCase().includes(lowerQ) ||
        p.category_name?.toLowerCase().includes(lowerQ)
    )
    .slice(0, 5);

  const matchedBrands = Array.from(
    new Set(
      demoProducts
        .filter((p) => p.brand_name.toLowerCase().includes(lowerQ))
        .map((p) => p.brand_name)
    )
  ).map((name) => ({ name, slug: name.toLowerCase().replace(/\s+/g, "-") }));

  const categories = ["Speakers", "Turntables", "Amplifiers", "Subwoofers", "Woofers"];
  const matchedCategories = categories
    .filter((c) => c.toLowerCase().includes(lowerQ))
    .map((name) => ({ name, slug: name.toLowerCase() }));

  return NextResponse.json({
    products: matchedProducts,
    brands: matchedBrands,
    categories: matchedCategories,
  });
}
