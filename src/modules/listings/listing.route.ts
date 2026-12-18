import { Router } from "express";
import { verifyAuth } from "../../middlewares/auth.middleware.js";
import {
  requireApprovedSeller,
  requireRole,
} from "../../middlewares/role.middleware.js";
import * as listingController from "./listing.controller.js";

const router = Router();

// Public routes
router.get("/", listingController.getPublicListings);

// Seller routes (specific paths before /:id)
router.get(
  "/my-listings",
  verifyAuth,
  requireApprovedSeller,
  listingController.getMyListings,
);
router.post(
  "/",
  verifyAuth,
  requireApprovedSeller,
  listingController.createListing,
);

// Admin routes (specific paths before /:id)
router.get(
  "/admin/all",
  verifyAuth,
  requireRole("admin"),
  listingController.getAllListingsAdmin,
);
router.patch(
  "/:id/status",
  verifyAuth,
  requireRole("admin"),
  listingController.updateListingStatus,
);
router.patch(
  "/:id/feature",
  verifyAuth,
  requireRole("admin"),
  listingController.toggleFeatureListing,
);

// Public detail & owner/admin edit/delete
router.get("/:id", listingController.getListingById);
router.patch(
  "/:id",
  verifyAuth,
  requireRole("seller", "admin"),
  listingController.updateListing,
);
router.delete(
  "/:id",
  verifyAuth,
  requireRole("seller", "admin"),
  listingController.deleteListing,
);

export const listingRoutes = router;
