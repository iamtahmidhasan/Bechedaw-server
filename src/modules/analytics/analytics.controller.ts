import type { Request, Response } from "express";
import * as analyticsService from "./analytics.service.js";

export async function getUserAnalytics(req: Request, res: Response) {
  const data = await analyticsService.getUserAnalytics(req.user!.id);
  res.json({ success: true, data });
}

export async function getSellerAnalytics(req: Request, res: Response) {
  const data = await analyticsService.getSellerAnalytics(req.user!.id);
  res.json({ success: true, data });
}

export async function getAdminAnalytics(_req: Request, res: Response) {
  const data = await analyticsService.getAdminAnalytics();
  res.json({ success: true, data });
}
