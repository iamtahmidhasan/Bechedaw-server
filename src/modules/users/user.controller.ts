import type { Request, Response } from "express";
import * as userService from "./user.service.js";
import {
  adminUpdateUserSchema,
  toggleBanSchema,
  updateProfileSchema,
} from "./user.validation.js";

export async function getMe(req: Request, res: Response) {
  const user = await userService.getUserById(req.user!.id);
  res.json({ success: true, data: user });
}

export async function updateMe(req: Request, res: Response) {
  const parsed = updateProfileSchema.parse(req.body);
  const updated = await userService.updateUserProfile(req.user!.id, parsed);
  res.json({ success: true, message: "Profile updated", data: updated });
}

export async function listUsers(req: Request, res: Response) {
  const search = req.query.search as string | undefined;
  const role = req.query.role as string | undefined;
  const sellerStatus = req.query.sellerStatus as string | undefined;
  const users = await userService.getAllUsers(search, role, sellerStatus);
  res.json({ success: true, data: users });
}

export async function toggleBan(req: Request, res: Response) {
  const { isBanned } = toggleBanSchema.parse(req.body);
  const updated = await userService.updateUserBan(String(req.params.id), isBanned);
  res.json({
    success: true,
    message: isBanned ? "User banned" : "User unbanned",
    data: updated,
  });
}

export async function promoteToSeller(req: Request, res: Response) {
  const updated = await userService.promoteToSeller(String(req.params.id));
  res.json({
    success: true,
    message: "User promoted to seller",
    data: updated,
  });
}

export async function getUserByIdAdmin(req: Request, res: Response) {
  const user = await userService.getUserById(String(req.params.id));
  if (!user) {
    res.status(404).json({ success: false, message: "User not found" });
    return;
  }
  res.json({ success: true, data: user });
}

export async function updateUserByIdAdmin(req: Request, res: Response) {
  const parsed = adminUpdateUserSchema.parse(req.body);
  const updated = await userService.updateUserProfile(
    String(req.params.id),
    parsed,
  );
  if (!updated) {
    res.status(404).json({ success: false, message: "User not found" });
    return;
  }
  res.json({ success: true, message: "User updated by admin", data: updated });
}

export async function toggleWishlist(req: Request, res: Response) {
  const result = await userService.toggleWishlist(
    req.user!.id,
    String(req.params.listingId),
  );
  if (!result) {
    res.status(400).json({ success: false, message: "Invalid listing ID" });
    return;
  }
  res.json({
    success: true,
    message: result.added ? "Added to wishlist" : "Removed from wishlist",
    data: result,
  });
}

export async function getWishlist(req: Request, res: Response) {
  const listings = await userService.getWishlistListings(req.user!.id);
  res.json({ success: true, data: listings });
}

export async function getMyActivity(req: Request, res: Response) {
  const data = await userService.getUserActivity(req.user!.id);
  res.json({ success: true, data });
}

export async function getUserActivityAdmin(req: Request, res: Response) {
  const data = await userService.getUserActivity(String(req.params.id));
  res.json({ success: true, data });
}

export async function listPublicSellers(_req: Request, res: Response) {
  const sellers = await userService.getPublicSellers();
  res.json({ success: true, data: sellers });
}

export async function getPublicSeller(req: Request, res: Response) {
  const data = await userService.getPublicSellerProfile(String(req.params.id));
  if (!data) {
    res.status(404).json({ success: false, message: "Seller not found" });
    return;
  }
  res.json({ success: true, data });
}
