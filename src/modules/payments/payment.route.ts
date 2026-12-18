import { Router } from "express";
import { verifyAuth } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import * as paymentController from "./payment.controller.js";

const router = Router();

router.post("/init", verifyAuth, paymentController.initPayment);
router.post("/verify", verifyAuth, paymentController.verifyPayment);
router.get("/my-payments", verifyAuth, paymentController.getMyPayments);

// Admin route
router.get(
  "/admin/all",
  verifyAuth,
  requireRole("admin"),
  paymentController.getAllPaymentsAdmin,
);

export const paymentRoutes = router;
