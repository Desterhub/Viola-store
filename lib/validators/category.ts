import { z } from "zod";

export const categorySchema = z.object({
  name: z.string().min(2, "Category name must be at least 2 characters"),
  slug: z.string().min(2, "Slug must be at least 2 characters"),
  icon_key: z.string().min(1, "Icon key is required (e.g. speaker, amplifier)"),
  description: z.string().optional().or(z.literal("")),
  banner_url: z.string().optional().or(z.literal("")),
  sort_order: z.coerce.number().int().default(0),
  is_active: z.boolean().default(true),
});

export const subcategorySchema = z.object({
  category_id: z.string().min(1, "Category is required"),
  name: z.string().min(2, "Subcategory name must be at least 2 characters"),
  slug: z.string().min(2, "Slug must be at least 2 characters"),
  sort_order: z.coerce.number().int().default(0),
  is_active: z.boolean().default(true),
});

export const brandSchema = z.object({
  name: z.string().min(2, "Brand name must be at least 2 characters"),
  slug: z.string().min(2, "Slug must be at least 2 characters"),
  logo_url: z.string().optional().or(z.literal("")), // Nullable per requirement #7
  show_on_home: z.boolean().default(false),
  sort_order: z.coerce.number().int().default(0),
});

export type CategoryFormValues = z.infer<typeof categorySchema>;
export type SubcategoryFormValues = z.infer<typeof subcategorySchema>;
export type BrandFormValues = z.infer<typeof brandSchema>;
