import { Router } from "express";
import * as aiController from "./ai.controller.js";

const router = Router();

router.post("/chat", aiController.chatWithAssistant);

export const aiRoutes = router;
