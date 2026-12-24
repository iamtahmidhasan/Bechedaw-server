import { z } from "zod";

export const createReviewSchema = z.object({
  orderId: z.string().min(1, "Order ID is required"),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(3, "Comment is too short").max(1000),
});

export const updateReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(3, "Comment is too short").max(1000),
});
