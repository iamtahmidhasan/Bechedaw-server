import { z } from "zod";

export const createListingSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().min(10).max(3000),
  images: z.array(z.string().url()).min(1, "At least one image URL is required"),
  price: z.number().positive("Price must be greater than 0"),
  stock: z.number().int().min(0, "Stock cannot be negative").optional(),
  categoryId: z.string().min(1, "Category is required"),
  condition: z.enum(["new", "like-new", "used", "refurbished"]),
  location: z.string().min(2).max(100),
});

export const updateListingSchema = createListingSchema.partial();

export const updateListingStatusSchema = z.object({
  status: z.enum(["pending", "approved", "rejected", "sold", "active"]),
});

export const toggleFeatureSchema = z.object({
  isFeatured: z.boolean(),
});
