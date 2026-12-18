import { Router } from "express";
import { verifyAuth } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import * as categoryController from "./category.controller.js";

const router = Router();

router.get("/", categoryController.getCategories);

// Admin routes
router.post("/", verifyAuth, requireRole("admin"), categoryController.createCategory);
router.patch("/:id", verifyAuth, requireRole("admin"), categoryController.updateCategory);
router.delete("/:id", verifyAuth, requireRole("admin"), categoryController.deleteCategory);

export const categoryRoutes = router;
