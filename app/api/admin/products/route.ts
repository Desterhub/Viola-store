import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAllCatalogProducts } from "@/lib/catalog/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function slugify(val: string) {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET() {
  try {
    const products = await getAllCatalogProducts({ includeDrafts: true });
    return NextResponse.json({ products });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to fetch products" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const adminClient = createAdminClient();

    const name = (body.name || "").trim();
    if (!name) {
      return NextResponse.json({ error: "Product name is required" }, { status: 400 });
    }

    const mainImageUrl =
      body.main_image_url ||
      (Array.isArray(body.images) && body.images.find((i: any) => i.is_main)?.url) ||
      (Array.isArray(body.images) && body.images[0]?.url) ||
      "/images/catalog/speaker-bookshelf-copper.jpg";

    const galleryUrls =
      Array.isArray(body.images) && body.images.length > 0
        ? body.images.map((i: any) => i.url).filter(Boolean)
        : body.gallery_urls && body.gallery_urls.length > 0
        ? body.gallery_urls
        : [mainImageUrl];

    const slug = body.slug || `${slugify(name)}-${Date.now().toString().slice(-4)}`;
    const priceMrp = Number(body.price_mrp) || 0;
    const priceDiscounted =
      body.price_discounted && Number(body.price_discounted) > 0 && Number(body.price_discounted) < priceMrp
        ? Number(body.price_discounted)
        : null;

    // Attempt direct DB insert if valid category_id & brand_id exist in Supabase
    let insertedDbProduct: any = null;
    try {
      let resolvedCategoryId = UUID_REGEX.test(body.category_id || "") ? body.category_id : null;
      let resolvedSubcategoryId = UUID_REGEX.test(body.subcategory_id || "") ? body.subcategory_id : null;
      let resolvedBrandId = UUID_REGEX.test(body.brand_id || "") ? body.brand_id : null;

      if (!resolvedCategoryId && body.category_slug) {
        const { data: catRow } = await adminClient
          .from("categories")
          .select("id")
          .eq("slug", body.category_slug)
          .maybeSingle();
        if (catRow?.id) resolvedCategoryId = catRow.id;
      }

      if (!resolvedBrandId && body.brand_name) {
        const bSlug = slugify(body.brand_name);
        const { data: brandRow } = await adminClient
          .from("brands")
          .select("id")
          .eq("slug", bSlug)
          .maybeSingle();
        if (brandRow?.id) resolvedBrandId = brandRow.id;
      }

      if (resolvedCategoryId && resolvedBrandId) {
        const { data: dbProd, error: dbErr } = await adminClient
          .from("products")
          .insert({
            name,
            slug,
            sku: body.sku || `VLA-${Date.now().toString().slice(-6)}`,
            category_id: resolvedCategoryId,
            subcategory_id: resolvedSubcategoryId,
            brand_id: resolvedBrandId,
            price_mrp: priceMrp || null,
            price_discounted: priceDiscounted,
            stock_qty: Number(body.stock_qty) || 0,
            status: body.status || "published",
            is_featured: Boolean(body.is_featured),
            short_description: body.short_description || "",
            description_html: body.description_html || "",
            specs: Array.isArray(body.specs) ? body.specs : [],
            main_image_url: mainImageUrl,
          })
          .select()
          .single();

        if (!dbErr && dbProd) {
          insertedDbProduct = dbProd;
          if (Array.isArray(body.images) && body.images.length > 0) {
            await adminClient.from("product_images").insert(
              body.images.map((img: any, idx: number) => ({
                product_id: dbProd.id,
                url: img.url,
                public_id: img.public_id || `img_${idx}`,
                alt: `${name} - ${idx + 1}`,
                sort_order: idx,
                is_main: img.is_main || idx === 0,
              }))
            );
          }
        }
      }
    } catch {
      // Fallback to custom catalog storage in settings table
    }

    if (!insertedDbProduct) {
      const { data: existingRow } = await adminClient
        .from("settings")
        .select("*")
        .eq("key", "catalog_custom_products")
        .maybeSingle();

      const currentList: any[] = Array.isArray((existingRow as any)?.value)
        ? (existingRow as any).value
        : [];

      const customProduct = {
        id: `prod-custom-${Date.now()}`,
        name,
        slug,
        sku: body.sku || `VLA-${Date.now().toString().slice(-6)}`,
        category_id: body.category_id || null,
        category_slug: body.category_slug || "speakers",
        category_name: body.category_name || "Speakers",
        subcategory_id: body.subcategory_id || null,
        subcategory_slug: body.subcategory_slug || "",
        subcategory_name: body.subcategory_name || "",
        brand_id: body.brand_id || null,
        brand_name: body.brand_name || "VIOLA",
        brand_slug: slugify(body.brand_name || "viola"),
        price_mrp: priceMrp,
        price_discounted: priceDiscounted,
        stock_qty: Number(body.stock_qty) || 0,
        status: body.status || "published",
        is_featured: Boolean(body.is_featured),
        short_description: body.short_description || "",
        description_html: body.description_html || "",
        specs: Array.isArray(body.specs) ? body.specs : [],
        main_image_url: mainImageUrl,
        gallery_urls: galleryUrls,
        created_at: new Date().toISOString(),
      };

      const { error: saveErr } = await adminClient.from("settings").upsert(
        {
          key: "catalog_custom_products",
          value: [customProduct, ...currentList],
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );

      if (saveErr) {
        return NextResponse.json({ error: saveErr.message }, { status: 500 });
      }
      insertedDbProduct = customProduct;
    }

    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/admin/products");

    return NextResponse.json({ success: true, product: insertedDbProduct });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to create product" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const adminClient = createAdminClient();
    const productId = body.id;

    if (!productId) {
      return NextResponse.json({ error: "Product ID is required" }, { status: 400 });
    }

    const mainImageUrl =
      body.main_image_url ??
      (Array.isArray(body.images) && body.images.find((i: any) => i.is_main)?.url) ??
      (Array.isArray(body.images) && body.images[0]?.url);

    const galleryUrls =
      Array.isArray(body.images) && body.images.length > 0
        ? body.images.map((i: any) => i.url).filter(Boolean)
        : Array.isArray(body.gallery_urls)
        ? body.gallery_urls
        : mainImageUrl
        ? [mainImageUrl]
        : undefined;

    // 1. If UUID exists in Supabase `products` table, update directly
    if (UUID_REGEX.test(productId)) {
      const dbUpdates: any = {};
      if (body.name !== undefined) dbUpdates.name = body.name;
      if (body.sku !== undefined) dbUpdates.sku = body.sku;
      if (body.price_mrp !== undefined) dbUpdates.price_mrp = Number(body.price_mrp);
      if (body.price_discounted !== undefined) {
        dbUpdates.price_discounted =
          body.price_discounted && Number(body.price_discounted) > 0
            ? Number(body.price_discounted)
            : null;
      }
      if (body.stock_qty !== undefined) dbUpdates.stock_qty = Number(body.stock_qty);
      if (body.status !== undefined) dbUpdates.status = body.status;
      if (body.is_featured !== undefined) dbUpdates.is_featured = Boolean(body.is_featured);
      if (body.short_description !== undefined) dbUpdates.short_description = body.short_description;
      if (body.description_html !== undefined) dbUpdates.description_html = body.description_html;
      if (body.specs !== undefined) dbUpdates.specs = body.specs;
      if (mainImageUrl !== undefined) dbUpdates.main_image_url = mainImageUrl;
      if (UUID_REGEX.test(body.category_id || "")) dbUpdates.category_id = body.category_id;
      if (UUID_REGEX.test(body.subcategory_id || "")) dbUpdates.subcategory_id = body.subcategory_id;
      if (UUID_REGEX.test(body.brand_id || "")) dbUpdates.brand_id = body.brand_id;

      if (Object.keys(dbUpdates).length > 0) {
        await adminClient.from("products").update(dbUpdates).eq("id", productId);
      }

      if (Array.isArray(body.images) && body.images.length > 0) {
        await adminClient.from("product_images").delete().eq("product_id", productId);
        await adminClient.from("product_images").insert(
          body.images.map((img: any, idx: number) => ({
            product_id: productId,
            url: img.url,
            public_id: img.public_id || `img_${idx}`,
            alt: `${body.name || "Product"} - ${idx + 1}`,
            sort_order: idx,
            is_main: img.is_main || idx === 0,
          }))
        );
      }
    }

    // 2. Always persist overrides in `settings.key = 'catalog_product_overrides'` so built-in catalog items & prices/photos persist reliably!
    const { data: existingOverridesRow } = await adminClient
      .from("settings")
      .select("*")
      .eq("key", "catalog_product_overrides")
      .maybeSingle();

    const currentOverrides: Record<string, any> =
      ((existingOverridesRow as any)?.value &&
        typeof (existingOverridesRow as any).value === "object" &&
        (existingOverridesRow as any).value) ||
      {};

    const overridePatch: Record<string, any> = {
      ...(currentOverrides[productId] || {}),
    };

    if (body.name !== undefined) overridePatch.name = body.name;
    if (body.sku !== undefined) overridePatch.sku = body.sku;
    if (body.price_mrp !== undefined) overridePatch.price_mrp = Number(body.price_mrp);
    if (body.price_discounted !== undefined) {
      overridePatch.price_discounted =
        body.price_discounted && Number(body.price_discounted) > 0
          ? Number(body.price_discounted)
          : null;
    }
    if (body.stock_qty !== undefined) overridePatch.stock_qty = Number(body.stock_qty);
    if (body.status !== undefined) overridePatch.status = body.status;
    if (body.is_featured !== undefined) overridePatch.is_featured = Boolean(body.is_featured);
    if (body.short_description !== undefined)
      overridePatch.short_description = body.short_description;
    if (body.description_html !== undefined) overridePatch.description_html = body.description_html;
    if (body.specs !== undefined) overridePatch.specs = body.specs;
    if (body.category_slug !== undefined) overridePatch.category_slug = body.category_slug;
    if (body.category_name !== undefined) overridePatch.category_name = body.category_name;
    if (body.subcategory_slug !== undefined) overridePatch.subcategory_slug = body.subcategory_slug;
    if (body.subcategory_name !== undefined) overridePatch.subcategory_name = body.subcategory_name;
    if (body.brand_name !== undefined) {
      overridePatch.brand_name = body.brand_name;
      overridePatch.brand_slug = slugify(body.brand_name);
    }
    if (mainImageUrl !== undefined) overridePatch.main_image_url = mainImageUrl;
    if (galleryUrls !== undefined) overridePatch.gallery_urls = galleryUrls;
    if (body._deleted !== undefined) overridePatch._deleted = Boolean(body._deleted);

    currentOverrides[productId] = overridePatch;

    const { error: overrideErr } = await adminClient.from("settings").upsert(
      {
        key: "catalog_product_overrides",
        value: currentOverrides,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );

    if (overrideErr) {
      return NextResponse.json({ error: overrideErr.message }, { status: 500 });
    }

    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/admin/products");
    if (body.slug) {
      revalidatePath(`/product/${body.slug}`);
    }

    return NextResponse.json({ success: true, override: overridePatch });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to update product" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing product id" }, { status: 400 });
    }

    const adminClient = createAdminClient();

    if (UUID_REGEX.test(id)) {
      await adminClient.from("products").delete().eq("id", id);
    }

    const { data: existingOverridesRow } = await adminClient
      .from("settings")
      .select("*")
      .eq("key", "catalog_product_overrides")
      .maybeSingle();

    const currentOverrides: Record<string, any> =
      (existingOverridesRow as any)?.value || {};
    currentOverrides[id] = { ...(currentOverrides[id] || {}), _deleted: true };

    await adminClient.from("settings").upsert(
      {
        key: "catalog_product_overrides",
        value: currentOverrides,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );

    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/admin/products");

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to delete product" },
      { status: 500 }
    );
  }
}
