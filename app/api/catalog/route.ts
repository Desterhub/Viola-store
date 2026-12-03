import { NextResponse } from "next/server";
import { getAllCatalogProducts } from "@/lib/catalog/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const categorySlug = searchParams.get("category");

    let products = await getAllCatalogProducts({ includeDrafts: false });

    if (categorySlug && categorySlug !== "all") {
      products = products.filter(
        (p) => p.category_slug?.toLowerCase() === categorySlug.toLowerCase()
      );
    }

    return NextResponse.json(
      { products },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { products: [], error: err?.message || "Failed to load catalog" },
      { status: 200 }
    );
  }
}
