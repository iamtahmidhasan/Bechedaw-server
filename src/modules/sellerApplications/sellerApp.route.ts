import { Router } from "express";
import { verifyAuth } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import * as sellerAppController from "./sellerApp.controller.js";

const router = Router();

router.post("/", verifyAuth, sellerAppController.applyForSeller);
router.get("/me", verifyAuth, sellerAppController.getMyApplication);

// Admin routes
router.get("/", verifyAuth, requireRole("admin"), sellerAppController.getAllApplications);
router.patch(
  "/:id/review",
  verifyAuth,
  requireRole("admin"),
  sellerAppController.reviewApplication,
);

export const sellerApplicationRoutes = router;
