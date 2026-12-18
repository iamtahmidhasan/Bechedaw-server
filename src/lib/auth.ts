import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import type { Db } from "mongodb";
import { env } from "../config/env.js";

export let auth: ReturnType<typeof createAuth>;

function createAuth(db: Db) {
  return betterAuth({
    baseURL: env.betterAuthUrl,
    secret: env.betterAuthSecret,
    trustedOrigins: [env.clientUrl],
    database: mongodbAdapter(db),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 6,
    },
    ...(env.googleClientId && env.googleClientSecret
      ? {
          socialProviders: {
            google: {
              clientId: env.googleClientId,
              clientSecret: env.googleClientSecret,
            },
          },
        }
      : {}),
    user: {
      modelName: "users",
      additionalFields: {
        profileImage: { type: "string", required: false, defaultValue: "" },
        phone: { type: "string", required: false, defaultValue: "" },
        address: { type: "string", required: false, defaultValue: "" },
        role: { type: "string", required: false, defaultValue: "user" },
        sellerStatus: { type: "string", required: false },
        businessName: { type: "string", required: false, defaultValue: "" },
        businessDescription: { type: "string", required: false, defaultValue: "" },
        isBanned: { type: "boolean", required: false, defaultValue: false },
        wishlist: { type: "string[]", required: false, defaultValue: [] },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const role = (user as Record<string, unknown>).role;
            if (role === "seller") {
              return {
                data: { ...user, role: "seller", sellerStatus: "pending", isBanned: false },
              };
            }
            return {
              data: { ...user, role: "user", sellerStatus: undefined, isBanned: false },
            };
          },
        },
      },
    },
    plugins: [jwt()],
    advanced: {
      defaultCookieAttributes: {
        sameSite: env.nodeEnv === "production" ? "none" : "lax",
        secure: env.nodeEnv === "production",
      },
    },
  });
}

export function initAuth(db: Db) {
  auth = createAuth(db);
  return auth;
}
