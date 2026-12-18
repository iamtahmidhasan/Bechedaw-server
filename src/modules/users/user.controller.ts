import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as userService from "./user.service.js";

export const getMe = catchAsync(async (req: Request, res: Response) => {
  const user = await userService.getMe(req.user!.id);
  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "Profile fetched successfully",
    data: user,
  });
});

export const updateMe = catchAsync(async (req: Request, res: Response) => {
  const user = await userService.updateMe(
    req.user!.id,
    req.user!.role,
    req.body,
  );
  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "Profile updated successfully",
    data: user,
  });
});

export const toggleWishlist = catchAsync(
  async (req: Request, res: Response) => {
    const result = await userService.toggleWishlist(
      req.user!.id,
      String(req.params.listingId),
    );
    sendResponse(res, {
      success: true,
      statusCode: 200,
      message: result.added
        ? "Listing added to wishlist"
        : "Listing removed from wishlist",
      data: result,
    });
  },
);

export const listUsers = catchAsync(async (req: Request, res: Response) => {
  const result = await userService.listUsers({
    search: req.query.search as string | undefined,
    role: req.query.role as string | undefined,
    sellerStatus: req.query.sellerStatus as string | undefined,
    page: req.query.page ? Number(req.query.page) : undefined,
    limit: req.query.limit ? Number(req.query.limit) : undefined,
  });

  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "Users fetched successfully",
    meta: result.meta,
    data: result.users,
  });
});

export const toggleBan = catchAsync(async (req: Request, res: Response) => {
  const updated = await userService.setUserBanStatus(
    String(req.params.id),
    req.user!.id,
    req.body.isBanned,
  );
  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: `User ${req.body.isBanned ? "banned" : "unbanned"} successfully`,
    data: updated,
  });
});

export const promoteToSeller = catchAsync(
  async (req: Request, res: Response) => {
    const updated = await userService.promoteUserToSeller(
      String(req.params.id),
    );
    sendResponse(res, {
      success: true,
      statusCode: 200,
      message: "User promoted to approved seller",
      data: updated,
    });
  },
);

export const updateSellerStatus = catchAsync(
  async (req: Request, res: Response) => {
    const updated = await userService.updateSellerStatus(
      String(req.params.id),
      req.body.sellerStatus,
    );
    sendResponse(res, {
      success: true,
      statusCode: 200,
      message: "Seller status updated successfully",
      data: updated,
    });
  },
);
