import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { ObjectId } from "mongodb";
import { db } from "../config/db.js";
import { env } from "../config/env.js";
import { auth } from "../lib/auth.js";

const jwks = createRemoteJWKSet(new URL(`${env.betterAuthUrl}/api/auth/jwks`));

export async function verifyAuth(req: Request, res: Response, next: NextFunction) {
  try {
    let userId: string | undefined;
    const authHeader = req.headers.authorization;

    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.slice(7);
      const { payload } = await jwtVerify(token, jwks, {
        issuer: env.betterAuthUrl,
        audience: env.betterAuthUrl,
      });
      userId = (payload.id as string) || (payload.sub as string);
    } else {
      const session = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers),
      });
      userId = session?.user?.id;
    }

    if (!userId) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const query = ObjectId.isValid(userId)
      ? { $or: [{ _id: new ObjectId(userId) }, { id: userId }] }
      : { id: userId };

    const user = await db.collection("users").findOne(query);
    if (!user) {
      res.status(401).json({ success: false, message: "User not found" });
      return;
    }

    if (user.isBanned) {
      res.status(403).json({ success: false, message: "Account is banned" });
      return;
    }

    req.user = {
      id: user._id.toString(),
      email: String(user.email),
      name: String(user.name),
      role: (user.role as "admin" | "user" | "seller") || "user",
      sellerStatus: (user.sellerStatus as "pending" | "approved" | "rejected") || null,
      isBanned: Boolean(user.isBanned),
    };

    next();
  } catch {
    res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
}
