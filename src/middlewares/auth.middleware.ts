import type { NextFunction, Request, Response } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { ObjectId } from "mongodb";
import { db } from "../config/db.js";
import { env } from "../config/env.js";

let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;

function getJWKS() {
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(`${env.authUrl}/api/auth/jwks`));
  }
  return jwks;
}

export async function verifyAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      res.status(401).json({ success: false, message: "Unauthorized: token missing" });
      return;
    }

    const token = authHeader.slice(7);
    const { payload } = await jwtVerify(token, getJWKS(), {
      issuer: env.authUrl,
      audience: env.authUrl,
    });

    const userId = (payload.id as string) || (payload.sub as string);
    if (!userId) {
      res.status(401).json({ success: false, message: "Invalid token payload" });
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

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    next();
    return;
  }

  try {
    const token = authHeader.slice(7);
    const { payload } = await jwtVerify(token, getJWKS(), {
      issuer: env.authUrl,
      audience: env.authUrl,
    });

    const userId = (payload.id as string) || (payload.sub as string);
    if (userId) {
      const query = ObjectId.isValid(userId)
        ? { $or: [{ _id: new ObjectId(userId) }, { id: userId }] }
        : { id: userId };

      const user = await db.collection("users").findOne(query);
      if (user && !user.isBanned) {
        req.user = {
          id: user._id.toString(),
          email: String(user.email),
          name: String(user.name),
          role: (user.role as "admin" | "user" | "seller") || "user",
          sellerStatus:
            (user.sellerStatus as "pending" | "approved" | "rejected") || null,
          isBanned: Boolean(user.isBanned),
        };
      }
    }
  } catch {
    // Ignore invalid/expired token for guest access
  }

  next();
}
