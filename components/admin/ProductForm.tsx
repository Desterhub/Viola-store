"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";
import { PillButton } from "@/components/common/PillButton";
import { TipTapEditor } from "@/components/admin/TipTapEditor";
import { SpecsBuilder } from "@/components/admin/SpecsBuilder";
import { CloudinaryUploader } from "@/components/admin/CloudinaryUploader";
import {
  productDraftSchema,
  productPublishSchema,
  type ProductDraftFormValues,
  type SpecItem,
  type ProductImageItem,
} from "@/lib/validators/product";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
  subcategories?: { id: string; name: string; slug: string }[];
}

interface BrandOption {
  id: string;
  name: string;
  slug: string;
}

interface ProductFormProps {
  initialData?: Partial<ProductDraftFormValues>;
  categories: CategoryOption[];
  brands: BrandOption[];
  isEdit?: boolean;
}

export function ProductForm({
  initialData,
  categories,
  brands: initialBrands,
  isEdit = false,
}: ProductFormProps) {
  const router = useRouter();
  const supabase = createClient();

  const [brands, setBrands] = useState<BrandOption[]>(initialBrands);
  const [showAddBrandModal, setShowAddBrandModal] = useState(false);
  const [newBrandName, setNewBrandName] = useState("");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Form State
  const [name, setName] = useState(initialData?.name || "");
  const [sku, setSku] = useState(initialData?.sku || "");
  const [categoryId, setCategoryId] = useState(initialData?.category_id || "");
  const [subcategoryId, setSubcategoryId] = useState(initialData?.subcategory_id || "");
  const [brandId, setBrandId] = useState(initialData?.brand_id || "");
  const [priceMrp, setPriceMrp] = useState<string>(
    initialData?.price_mrp ? String(initialData.price_mrp) : ""
  );
  const [priceDiscounted, setPriceDiscounted] = useState<string>(
    initialData?.price_discounted ? String(initialData.price_discounted) : ""
  );
  const [stockQty, setStockQty] = useState<string>(
    initialData?.stock_qty !== undefined ? String(initialData.stock_qty) : "10"
  );
  const [images, setImages] = useState<ProductImageItem[]>(initialData?.images || []);
  const [descriptionHtml, setDescriptionHtml] = useState(initialData?.description_html || "");
  const [shortDescription, setShortDescription] = useState(initialData?.short_description || "");
  const [specs, setSpecs] = useState<SpecItem[]>(initialData?.specs || []);
  const [isFeatured, setIsFeatured] = useState<boolean>(initialData?.is_featured || false);
  const [status, setStatus] = useState<"draft" | "published">(
    initialData?.status || "draft"
  );

  // Available subcategories filtered by selected category
  const selectedCategory = categories.find((c) => c.id === categoryId);
  const availableSubcategories = selectedCategory?.subcategories || [];

  // Auto-generate slug from name
  const generateSlug = (val: string) =>
    val
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const handleAddBrand = async () => {
    if (!newBrandName.trim()) return;
    const slug = generateSlug(newBrandName);

    try {
      const { data, error } = await supabase
        .from("brands")
        .insert({ name: newBrandName.trim(), slug })
        .select("id, name, slug")
        .single();

      if (error) {
        toast.error(`Brand error: ${error.message}`);
        return;
      }

      setBrands([...brands, data]);
      setBrandId(data.id);
      setNewBrandName("");
      setShowAddBrandModal(false);
      toast.success(`Brand "${data.name}" added`);
    } catch {
      // Fallback for local mock
      const newB = { id: `brand-${Date.now()}`, name: newBrandName.trim(), slug };
      setBrands([...brands, newB]);
      setBrandId(newB.id);
      setNewBrandName("");
      setShowAddBrandModal(false);
      toast.success(`Brand added`);
    }
  };

  const handleSave = async (targetStatus: "draft" | "published") => {
    setErrors({});
    const mainImg = images.find((i) => i.is_main)?.url || images[0]?.url || "";

    const payload: any = {
      name: name.trim(),
      slug: generateSlug(name) || `prod-${Date.now()}`,
      sku: sku.trim(),
      category_id: categoryId || null,
      subcategory_id: subcategoryId || null,
      brand_id: brandId || null,
      price_mrp: priceMrp ? Number(priceMrp) : null,
      price_discounted: priceDiscounted ? Number(priceDiscounted) : null,
      stock_qty: stockQty ? parseInt(stockQty, 10) : 0,
      status: targetStatus,
      is_featured: isFeatured,
      short_description: shortDescription.trim(),
      description_html: descriptionHtml,
      specs,
      images,
      main_image_url: mainImg,
    };

    // Validation
    if (targetStatus === "published") {
      const result = productPublishSchema.safeParse(payload);
      if (!result.success) {
        const errMap: Record<string, string> = {};
        result.error.issues.forEach((issue) => {
          const path = issue.path[0]?.toString() || "form";
          errMap[path] = issue.message;
        });
        setErrors(errMap);
        toast.error("Please fill all required fields to publish");
        return;
      }
    } else {
      const result = productDraftSchema.safeParse(payload);
      if (!result.success) {
        const errMap: Record<string, string> = {};
        result.error.issues.forEach((issue) => {
          const path = issue.path[0]?.toString() || "form";
          errMap[path] = issue.message;
        });
        setErrors(errMap);
        return;
      }
    }

    setSaving(true);
    try {
      const { id, images: imgList, ...dbPayload } = payload;

      let productId = initialData?.id;

      if (isEdit && productId) {
        const { error } = await supabase
          .from("products")
          .update(dbPayload)
          .eq("id", productId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("products")
          .insert(dbPayload)
          .select("id")
          .single();
        if (error) throw error;
        productId = data.id;
      }

      // Sync product images
      if (productId && images.length > 0) {
        // Clear old images for simplicity or insert new ones
        await supabase.from("product_images").delete().eq("product_id", productId);
        const imagesToInsert = images.map((img, idx) => ({
          product_id: productId,
          url: img.url,
          public_id: img.public_id || `img_${idx}`,
          alt: `${name} - Image ${idx + 1}`,
          sort_order: idx,
          is_main: img.is_main || idx === 0,
        }));
        await supabase.from("product_images").insert(imagesToInsert);
      }

      toast.success(
        targetStatus === "published"
          ? "Product published successfully!"
          : "Product saved as draft."
      );
      router.push("/admin/products");
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to save product.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-8 pb-16">
      {/* Header matching Image 4 */}
      <div className="flex items-center gap-3">
        <Link
          href="/admin/products"
          className="p-2 -ml-2 text-[#6B7280] hover:text-[#111111] rounded-full hover:bg-white transition-colors"
          aria-label="Back to products"
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={1.5} />
        </Link>
        <div>
          <h1 className="text-xl font-medium text-[#111111]">
            {isEdit ? "Edit Product" : "Add Product"}
          </h1>
          <p className="text-xs text-[#6B7280]">
            Fill in the specifications and details for this audio component.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-8 border border-[#E5E7EB] space-y-7 shadow-subtle">
        {/* ROW 1: Product Name* | SKU* */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium text-[#111111] mb-1.5">
              Product Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. KEF Q350 Bookshelf Speakers"
              className="w-full h-11 px-4 bg-white border border-[#E5E7EB] rounded-2xl text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
            />
            {errors.name && (
              <p className="text-[11px] text-[#DC2626] mt-1 pl-2">{errors.name}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#111111] mb-1.5">
              SKU *
            </label>
            <input
              type="text"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="e.g. KEF-Q350-BK"
              className="w-full h-11 px-4 bg-white border border-[#E5E7EB] rounded-2xl text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
            />
            {errors.sku && (
              <p className="text-[11px] text-[#DC2626] mt-1 pl-2">{errors.sku}</p>
            )}
          </div>
        </div>

        {/* ROW 2: Category* | Subcategory* */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium text-[#111111] mb-1.5">
              Category *
            </label>
            <select
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setSubcategoryId("");
              }}
              className="w-full h-11 px-4 bg-white border border-[#E5E7EB] rounded-2xl text-xs text-[#111111] focus:outline-none focus:border-[#111111] cursor-pointer"
            >
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {errors.category_id && (
              <p className="text-[11px] text-[#DC2626] mt-1 pl-2">
                {errors.category_id}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#111111] mb-1.5">
              Subcategory *
            </label>
            <select
              value={subcategoryId}
              onChange={(e) => setSubcategoryId(e.target.value)}
              disabled={!categoryId || availableSubcategories.length === 0}
              className="w-full h-11 px-4 bg-white border border-[#E5E7EB] rounded-2xl text-xs text-[#111111] focus:outline-none focus:border-[#111111] disabled:bg-[#F3F4F6] cursor-pointer"
            >
              <option value="">Select Subcategory</option>
              {availableSubcategories.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {errors.subcategory_id && (
              <p className="text-[11px] text-[#DC2626] mt-1 pl-2">
                {errors.subcategory_id}
              </p>
            )}
          </div>
        </div>

        {/* ROW 3: Brand* | Price (₹)* | Discount Price (₹) | Stock Quantity* */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-[#111111]">
                Brand *
              </label>
              <button
                type="button"
                onClick={() => setShowAddBrandModal(true)}
                className="text-[11px] text-gold hover:underline font-medium"
              >
                + New
              </button>
            </div>
            <select
              value={brandId}
              onChange={(e) => setBrandId(e.target.value)}
              className="w-full h-11 px-3 bg-white border border-[#E5E7EB] rounded-2xl text-xs text-[#111111] focus:outline-none focus:border-[#111111] cursor-pointer"
            >
              <option value="">Select Brand</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            {errors.brand_id && (
              <p className="text-[11px] text-[#DC2626] mt-1 pl-2">{errors.brand_id}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#111111] mb-1.5">
              Price (₹) *
            </label>
            <input
              type="number"
              value={priceMrp}
              onChange={(e) => setPriceMrp(e.target.value)}
              placeholder="e.g. 62000"
              className="w-full h-11 px-3.5 bg-white border border-[#E5E7EB] rounded-2xl text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
            />
            {errors.price_mrp && (
              <p className="text-[11px] text-[#DC2626] mt-1 pl-2">{errors.price_mrp}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#111111] mb-1.5">
              Discount Price (₹)
            </label>
            <input
              type="number"
              value={priceDiscounted}
              onChange={(e) => setPriceDiscounted(e.target.value)}
              placeholder="e.g. 58000"
              className="w-full h-11 px-3.5 bg-white border border-[#E5E7EB] rounded-2xl text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
            />
            {errors.price_discounted && (
              <p className="text-[11px] text-[#DC2626] mt-1 pl-2">
                {errors.price_discounted}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#111111] mb-1.5">
              Stock Quantity *
            </label>
            <input
              type="number"
              value={stockQty}
              onChange={(e) => setStockQty(e.target.value)}
              placeholder="10"
              className="w-full h-11 px-3.5 bg-white border border-[#E5E7EB] rounded-2xl text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
            />
            {errors.stock_qty && (
              <p className="text-[11px] text-[#DC2626] mt-1 pl-2">{errors.stock_qty}</p>
            )}
          </div>
        </div>

        {/* ROW 4: Product Images* */}
        <div>
          <label className="block text-xs font-medium text-[#111111] mb-2">
            Product Images *
          </label>
          <CloudinaryUploader images={images} onChange={setImages} />
          {errors.images && (
            <p className="text-[11px] text-[#DC2626] mt-1 pl-2">{errors.images}</p>
          )}
        </div>

        {/* ROW 5: Description* (TipTap Rich Text Toolbar) */}
        <div>
          <label className="block text-xs font-medium text-[#111111] mb-2">
            Description *
          </label>
          <TipTapEditor
            value={descriptionHtml}
            onChange={setDescriptionHtml}
            placeholder="Write a product description..."
          />
          {errors.description_html && (
            <p className="text-[11px] text-[#DC2626] mt-1 pl-2">
              {errors.description_html}
            </p>
          )}
        </div>

        {/* Short Description */}
        <div>
          <label className="block text-xs font-medium text-[#111111] mb-1.5">
            Short Summary (1-2 sentences)
          </label>
          <input
            type="text"
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            placeholder="High-resolution compact bookshelf speaker with Uni-Q driver array..."
            className="w-full h-11 px-4 bg-white border border-[#E5E7EB] rounded-2xl text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
          />
        </div>

        {/* ROW 6: Specifications (Dynamic Key/Value rows) */}
        <div>
          <label className="block text-xs font-medium text-[#111111] mb-2">
            Specifications
          </label>
          <SpecsBuilder specs={specs} onChange={setSpecs} />
        </div>

        {/* ROW 7: Featured Product Toggle */}
        <div className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between">
          <div>
            <h4 className="text-xs font-medium text-[#111111]">Featured Product</h4>
            <p className="text-[11px] text-[#6B7280]">
              Show this product on the homepage featured section
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsFeatured(!isFeatured)}
            className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ${
              isFeatured ? "bg-[#111111]" : "bg-[#E5E7EB]"
            }`}
            aria-label="Toggle featured"
          >
            <div
              className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                isFeatured ? "translate-x-6" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        {/* FOOTER ACTIONS matching Image 4 */}
        <div className="pt-6 border-t border-[#E5E7EB] flex items-center justify-end gap-3">
          <PillButton
            type="button"
            variant="secondary"
            onClick={() => handleSave("draft")}
            isLoading={saving}
          >
            Save as Draft
          </PillButton>
          <PillButton
            type="button"
            variant="primary"
            onClick={() => handleSave("published")}
            isLoading={saving}
          >
            Publish
          </PillButton>
        </div>
      </div>

      {/* Add New Brand Modal */}
      {showAddBrandModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <h3 className="text-sm font-semibold text-[#111111]">Add New Brand</h3>
            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">
                Brand Name
              </label>
              <input
                type="text"
                value={newBrandName}
                onChange={(e) => setNewBrandName(e.target.value)}
                placeholder="e.g. Bowers & Wilkins"
                className="w-full h-10 px-3 bg-[#F3F4F6] rounded-xl text-xs text-[#111111] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <PillButton
                variant="ghost"
                size="sm"
                onClick={() => setShowAddBrandModal(false)}
              >
                Cancel
              </PillButton>
              <PillButton variant="primary" size="sm" onClick={handleAddBrand}>
                Save Brand
              </PillButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
