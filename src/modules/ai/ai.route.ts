import { Router } from "express";
import { optionalAuth, verifyAuth } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import * as aiController from "./ai.controller.js";

const router = Router();

router.post("/chat", optionalAuth, aiController.chatWithAssistant);
router.get(
  "/history",
  verifyAuth,
  requireRole("admin"),
  aiController.getChatHistory,
);

export const aiRoutes = router;
