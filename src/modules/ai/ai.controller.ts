import type { Request, Response } from "express";
import * as aiService from "./ai.service.js";
import { chatSchema } from "./ai.validation.js";

export async function chatWithAssistant(req: Request, res: Response) {
  const { message } = chatSchema.parse(req.body);
  const result = await aiService.askBechedawAssistant(message);
  res.json({
    success: true,
    data: result,
  });
}
