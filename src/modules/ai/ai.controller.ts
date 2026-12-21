import type { Request, Response } from "express";
import * as aiService from "./ai.service.js";
import { chatSchema } from "./ai.validation.js";

export async function chatWithAssistant(req: Request, res: Response) {
  const { message } = chatSchema.parse(req.body);
  const result = await aiService.askBechedawAssistant(message, req.user);
  res.json({
    success: true,
    data: result,
  });
}

export async function getChatHistory(_req: Request, res: Response) {
  const data = await aiService.getChatHistory();
  res.json({
    success: true,
    data,
  });
}
