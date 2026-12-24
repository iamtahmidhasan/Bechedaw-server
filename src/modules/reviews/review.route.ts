import { Router } from "express";
import { verifyAuth } from "../../middlewares/auth.middleware.js";
import {
  requireApprovedSeller,
  requireRole,
} from "../../middlewares/role.middleware.js";
import * as reviewController from "./review.controller.js";

const router = Router();

router.post("/", verifyAuth, reviewController.createReview);
router.patch("/:id", verifyAuth, reviewController.updateMyReview);
router.get("/my-reviews", verifyAuth, reviewController.getMyReviews);
router.get(
  "/my-seller-reviews",
  verifyAuth,
  requireApprovedSeller,
  reviewController.getMySellerReviews,
);
router.patch(
  "/:id/reply",
  verifyAuth,
  requireApprovedSeller,
  reviewController.replyToReview,
);
router.get("/seller/:sellerId", reviewController.getSellerReviews);

// Admin routes
router.get(
  "/admin/all",
  verifyAuth,
  requireRole("admin"),
  reviewController.getAllReviewsAdmin,
);
router.delete(
  "/:id",
  verifyAuth,
  requireRole("admin"),
  reviewController.deleteReviewAdmin,
);

export const reviewRoutes = router;
