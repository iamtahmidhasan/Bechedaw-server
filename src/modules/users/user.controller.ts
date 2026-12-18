import type { Request, Response } from "express";
import * as userService from "./user.service.js";
import { toggleBanSchema, updateProfileSchema } from "./user.validation.js";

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
  const users = await userService.getAllUsers(search, role);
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
