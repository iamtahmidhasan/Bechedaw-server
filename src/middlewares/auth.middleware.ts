import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { ObjectId } from "mongodb";
import { collections } from "../config/db.js";
import { env } from "../config/env.js";
import { getAuth } from "../lib/auth.js";
import type { SellerStatus, UserRole } from "../types/express.d.js";
import { AppError } from "../utils/AppError.js";

const jwks = createRemoteJWKSet(
  new URL(`${env.betterAuthUrl}/api/auth/jwks`),
);

async function resolveUserFromDb(userId: string) {
  const filter = ObjectId.isValid(userId)
    ? { $or: [{ _id: new ObjectId(userId) }, { id: userId }] }
    : { id: userId };

  const user = await collections.users().findOne(filter);
  if (!user) {
    throw new AppError(401, "Authenticated user not found");
  }
  if (user.isBanned) {
    throw new AppError(403, "Your account has been suspended");
  }

  return {
    id: user._id ? user._id.toString() : String(user.id),
    email: String(user.email),
    name: String(user.name),
    role: (user.role as UserRole) || "user",
    sellerStatus: (user.sellerStatus as SellerStatus | undefined) ?? null,
    isBanned: Boolean(user.isBanned),
  };
}

export async function verifyAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    let userId: string | undefined;

    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.slice(7).trim();
      if (!token) {
        throw new AppError(401, "Authentication token is missing");
      }

      const { payload } = await jwtVerify(token, jwks, {
        issuer: env.betterAuthUrl,
        audience: env.betterAuthUrl,
      });

      userId =
        (payload.id as string | undefined) ??
        (payload.sub as string | undefined);
    } else {
      const session = await getAuth().api.getSession({
        headers: fromNodeHeaders(req.headers),
      });
      userId = session?.user?.id;
    }

    if (!userId) {
      throw new AppError(401, "Unauthorized: valid authentication required");
    }

    req.user = await resolveUserFromDb(userId);
    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }
    next(new AppError(401, "Invalid or expired authentication token"));
  }
}
