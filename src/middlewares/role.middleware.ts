import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "../types/express.d.js";
import { AppError } from "../utils/AppError.js";

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, "Unauthorized"));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          403,
          "Forbidden: you do not have permission to access this resource",
        ),
      );
      return;
    }

    next();
  };
}

export function requireApprovedSeller(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (!req.user) {
    next(new AppError(401, "Unauthorized"));
    return;
  }

  if (req.user.role !== "seller") {
    next(new AppError(403, "Forbidden: seller account required"));
    return;
  }

  if (req.user.sellerStatus !== "approved") {
    next(
      new AppError(
        403,
        "Your seller account is not approved yet. Admin approval is required.",
      ),
    );
    return;
  }

  next();
}
