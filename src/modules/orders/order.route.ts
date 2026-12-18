import { Router } from "express";
import { verifyAuth } from "../../middlewares/auth.middleware.js";
import {
  requireApprovedSeller,
  requireRole,
} from "../../middlewares/role.middleware.js";
import * as orderController from "./order.controller.js";

const router = Router();

router.post("/", verifyAuth, orderController.createOrder);
router.get("/my-orders", verifyAuth, orderController.getMyOrders);
router.get(
  "/my-sales",
  verifyAuth,
  requireApprovedSeller,
  orderController.getMySales,
);

// Admin route (before /:id)
router.get(
  "/admin/all",
  verifyAuth,
  requireRole("admin"),
  orderController.getAllOrdersAdmin,
);

router.get("/:id", verifyAuth, orderController.getOrderById);
router.patch("/:id/status", verifyAuth, orderController.updateOrderStatus);

export const orderRoutes = router;
