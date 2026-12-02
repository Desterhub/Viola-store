import { z } from "zod";

export const specItemSchema = z.object({
  key: z.string().min(1, "Specification name is required"),
  value: z.string().min(1, "Specification value is required"),
});

export const productImageSchema = z.object({
  id: z.string().optional(),
  url: z.string().min(1, "Valid image URL is required"),
  public_id: z.string().default(""),
  alt: z.string().optional(),
  sort_order: z.number().default(0),
  is_main: z.boolean().default(false),
});

// Draft schema: fields are optional to allow saving partial work
export const productDraftSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "Product name is required"),
  slug: z.string().optional(),
  sku: z.string().optional().or(z.literal("")),
  category_id: z.string().optional().or(z.literal("")),
  subcategory_id: z.string().optional().or(z.literal("")),
  brand_id: z.string().optional().or(z.literal("")),
  price_mrp: z.coerce.number().optional().nullable(),
  price_discounted: z.coerce.number().optional().nullable(),
  stock_qty: z.coerce.number().int().min(0, "Stock cannot be negative").default(0),
  low_stock_threshold: z.coerce.number().int().min(0).default(5),
  status: z.enum(["draft", "published"]).default("draft"),
  is_featured: z.boolean().default(false),
  short_description: z.string().optional().or(z.literal("")),
  description_html: z.string().optional().or(z.literal("")),
  tags: z.array(z.string()).default([]),
  specs: z.array(specItemSchema).default([]),
  images: z.array(productImageSchema).default([]),
  seo_title: z.string().optional().or(z.literal("")),
  seo_description: z.string().optional().or(z.literal("")),
});

// Publish schema: strict validation for all required fields marked with *
export const productPublishSchema = productDraftSchema
  .extend({
    name: z.string().min(2, "Product name must be at least 2 characters"),
    sku: z.string().min(2, "SKU is required to publish"),
    category_id: z.string().min(1, "Please select a category"),
    subcategory_id: z.string().min(1, "Please select a subcategory"),
    brand_id: z.string().min(1, "Please select a brand"),
    price_mrp: z.coerce.number().positive("MRP must be greater than 0"),
    price_discounted: z.coerce.number().positive("Discounted price must be greater than 0").optional().nullable(),
    stock_qty: z.coerce.number().int().min(0, "Stock cannot be negative"),
    images: z.array(productImageSchema).min(1, "At least one product image is required to publish"),
    description_html: z.string().min(10, "Please provide a detailed product description"),
  })
  .refine(
    (data) => {
      if (data.price_discounted && data.price_mrp) {
        return data.price_discounted < data.price_mrp;
      }
      return true;
    },
    {
      message: "Discounted price must be strictly less than MRP",
      path: ["price_discounted"],
    }
  );

export type SpecItem = z.infer<typeof specItemSchema>;
export type ProductImageItem = z.infer<typeof productImageSchema>;
export type ProductDraftFormValues = z.infer<typeof productDraftSchema>;
export type ProductPublishFormValues = z.infer<typeof productPublishSchema>;
