import { z } from "zod";

const savedAddressSchema = z.object({
  id: z.string().min(1),
  label: z.enum(["Home", "Work", "Other"]),
  street: z.string().min(2).max(200),
  city: z.string().min(2).max(80),
  area: z.string().max(120).optional(),
  postalCode: z.string().max(20).optional(),
  phone: z.string().max(30).optional(),
  isDefault: z.boolean().optional(),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  profileImage: z.string().trim().max(500).optional(),
  phone: z.string().trim().max(30).optional(),
  bio: z.string().trim().max(300).optional(),
  address: z.string().trim().max(200).optional(),
  addresses: z.array(savedAddressSchema).optional(),
  deliveryLocation: z
    .object({
      city: z.string().max(80).optional(),
      area: z.string().max(120).optional(),
      postalCode: z.string().max(20).optional(),
      instructions: z.string().max(300).optional(),
    })
    .optional(),
  businessName: z.string().max(120).optional(),
  businessDescription: z.string().max(1000).optional(),
});

export const toggleBanSchema = z.object({
  isBanned: z.boolean(),
});

export const adminUpdateUserSchema = updateProfileSchema.extend({
  role: z.enum(["admin", "user", "seller"]).optional(),
  sellerStatus: z.enum(["pending", "approved", "rejected"]).optional(),
  isBanned: z.boolean().optional(),
});
