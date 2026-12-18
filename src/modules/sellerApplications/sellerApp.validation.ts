import { z } from "zod";

export const createApplicationSchema = z.object({
  businessName: z.string().min(2).max(120),
  businessDescription: z.string().min(10).max(1000),
  nidOrDocument: z.string().min(4, "NID or document reference is required"),
});

export const reviewApplicationSchema = z.object({
  status: z.enum(["approved", "rejected"]),
});
