import { z } from "zod";

export const createOrderSchema = z.object({
  listingId: z.string().min(1, "Listing ID is required"),
  shippingAddress: z.string().min(5, "Shipping address is required").max(300),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    "pending",
    "confirmed",
    "shipped",
    "delivered",
    "cancelled",
    "refunded",
  ]),
});
