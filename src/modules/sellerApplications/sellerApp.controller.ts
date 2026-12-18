import type { Request, Response } from "express";
import * as sellerAppService from "./sellerApp.service.js";
import {
  createApplicationSchema,
  reviewApplicationSchema,
} from "./sellerApp.validation.js";

export async function applyForSeller(req: Request, res: Response) {
  if (req.user!.role === "seller" && req.user!.sellerStatus === "approved") {
    res.status(400).json({ success: false, message: "You are already an approved seller" });
    return;
  }

  const parsed = createApplicationSchema.parse(req.body);
  const application = await sellerAppService.applyForSeller(req.user!.id, parsed);
  res.status(201).json({
    success: true,
    message: "Seller application submitted",
    data: application,
  });
}

export async function getMyApplication(req: Request, res: Response) {
  const application = await sellerAppService.getMyApplication(req.user!.id);
  res.json({ success: true, data: application });
}

export async function getAllApplications(req: Request, res: Response) {
  const status = req.query.status as string | undefined;
  const applications = await sellerAppService.getAllApplications(status);
  res.json({ success: true, data: applications });
}

export async function reviewApplication(req: Request, res: Response) {
  const { status } = reviewApplicationSchema.parse(req.body);
  const updated = await sellerAppService.reviewApplication(
    String(req.params.id),
    req.user!.id,
    status,
  );

  if (!updated) {
    res.status(404).json({ success: false, message: "Application not found" });
    return;
  }

  res.json({
    success: true,
    message: `Seller application ${status}`,
    data: updated,
  });
}
