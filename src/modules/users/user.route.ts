import { Router } from "express";
import { verifyAuth } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import { validateRequest } from "../../middlewares/validate.middleware.js";
import * as userController from "./user.controller.js";
import {
  toggleBanSchema,
  updateProfileSchema,
  updateSellerStatusSchema,
} from "./user.validation.js";

const router = Router();

router.get("/me", verifyAuth, userController.getMe);
router.patch(
  "/me",
  verifyAuth,
  validateRequest(updateProfileSchema),
  userController.updateMe,
);
router.post("/wishlist/:listingId", verifyAuth, userController.toggleWishlist);

// Admin user & seller management
router.get("/", verifyAuth, requireRole("admin"), userController.listUsers);
router.patch(
  "/:id/ban",
  verifyAuth,
  requireRole("admin"),
  validateRequest(toggleBanSchema),
  userController.toggleBan,
);
router.patch(
  "/:id/promote-seller",
  verifyAuth,
  requireRole("admin"),
  userController.promoteToSeller,
);
router.patch(
  "/:id/seller-status",
  verifyAuth,
  requireRole("admin"),
  validateRequest(updateSellerStatusSchema),
  userController.updateSellerStatus,
);

export const userRoutes = router;
