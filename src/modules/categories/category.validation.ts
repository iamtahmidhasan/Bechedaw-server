import { z } from "zod";

export const createCategorySchema = z.object({
  name: z.string().min(2).max(60),
  description: z.string().min(5).max(300),
  image: z.string().url("Valid image URL is required"),
  isActive: z.boolean().optional(),
});

export const updateCategorySchema = createCategorySchema.partial();
