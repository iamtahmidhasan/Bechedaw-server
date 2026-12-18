import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "../types/express.d.js";

export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ success: false, message: "Forbidden: access denied" });
      return;
    }
    next();
  };
}

export function requireApprovedSeller(req: Request, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== "seller" || req.user.sellerStatus !== "approved") {
    res.status(403).json({
      success: false,
      message: "Approved seller account required",
    });
    return;
  }
  next();
}
