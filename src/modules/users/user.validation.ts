import { z } from "zod";

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  profileImage: z.string().url().or(z.literal("")).optional(),
  phone: z.string().max(30).optional(),
  address: z.string().max(200).optional(),
  businessName: z.string().max(120).optional(),
  businessDescription: z.string().max(1000).optional(),
});

export const toggleBanSchema = z.object({
  isBanned: z.boolean(),
});
