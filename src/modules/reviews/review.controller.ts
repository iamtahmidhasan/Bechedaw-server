import type { Request, Response } from "express";
import * as reviewService from "./review.service.js";
import { createReviewSchema, updateReviewSchema } from "./review.validation.js";

export async function createReview(req: Request, res: Response) {
  const parsed = createReviewSchema.parse(req.body);
  const review = await reviewService.createReview(req.user!.id, parsed);
  res.status(201).json({
    success: true,
    message: "Review submitted",
    data: review,
  });
}

export async function getSellerReviews(req: Request, res: Response) {
  const result = await reviewService.getSellerReviews(
    String(req.params.sellerId),
  );
  res.json({ success: true, data: result });
}

export async function getMyReviews(req: Request, res: Response) {
  const reviews = await reviewService.getMyReviews(req.user!.id);
  res.json({ success: true, data: reviews });
}

export async function getAllReviewsAdmin(_req: Request, res: Response) {
  const reviews = await reviewService.getAllReviewsAdmin();
  res.json({ success: true, data: reviews });
}

export async function deleteReviewAdmin(req: Request, res: Response) {
  const deleted = await reviewService.deleteReviewAdmin(String(req.params.id));
  if (!deleted) {
    res.status(404).json({ success: false, message: "Review not found" });
    return;
  }
  res.json({ success: true, message: "Review removed" });
}

export async function getMySellerReviews(req: Request, res: Response) {
  const result = await reviewService.getSellerReviews(req.user!.id);
  res.json({ success: true, data: result });
}

export async function replyToReview(req: Request, res: Response) {
  const updated = await reviewService.replyToReview(
    String(req.params.id),
    req.user!.id,
    String(req.body?.sellerReply || ""),
  );
  res.json({ success: true, message: "Reply posted", data: updated });
}

export async function updateMyReview(req: Request, res: Response) {
  const parsed = updateReviewSchema.parse(req.body);
  const updated = await reviewService.updateMyReview(
    String(req.params.id),
    req.user!.id,
    parsed,
  );
  res.json({ success: true, message: "Review updated", data: updated });
}
