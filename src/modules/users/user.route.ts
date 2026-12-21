import { Router } from "express";
import { verifyAuth } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import * as userController from "./user.controller.js";

const router = Router();

// Public seller directory routes
router.get("/public/sellers", userController.listPublicSellers);
router.get("/public/sellers/:id", userController.getPublicSeller);

router.get("/me", verifyAuth, userController.getMe);
router.patch("/me", verifyAuth, userController.updateMe);
router.get("/me/activity", verifyAuth, userController.getMyActivity);
router.get("/wishlist", verifyAuth, userController.getWishlist);
router.post("/wishlist/:listingId", verifyAuth, userController.toggleWishlist);

// Admin routes
router.get("/", verifyAuth, requireRole("admin"), userController.listUsers);
router.get("/:id", verifyAuth, requireRole("admin"), userController.getUserByIdAdmin);
router.get(
  "/:id/activity",
  verifyAuth,
  requireRole("admin"),
  userController.getUserActivityAdmin,
);
router.patch("/:id", verifyAuth, requireRole("admin"), userController.updateUserByIdAdmin);
router.patch("/:id/ban", verifyAuth, requireRole("admin"), userController.toggleBan);
router.patch(
  "/:id/promote-seller",
  verifyAuth,
  requireRole("admin"),
  userController.promoteToSeller,
);

export const userRoutes = router;
