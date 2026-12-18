import { Router } from "express";
import { verifyAuth } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import * as reviewController from "./review.controller.js";

const router = Router();

router.post("/", verifyAuth, reviewController.createReview);
router.get("/my-reviews", verifyAuth, reviewController.getMyReviews);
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
