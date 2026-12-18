import { z } from "zod";

export const initPaymentSchema = z.object({
  orderId: z.string().min(1, "Order ID is required"),
});

export const verifyPaymentSchema = z.object({
  sessionId: z.string().min(1, "Stripe session ID is required"),
});
