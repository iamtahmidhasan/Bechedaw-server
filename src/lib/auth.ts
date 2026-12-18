import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import type { Db } from "mongodb";
import { env } from "../config/env.js";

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
        businessDescription: {
          type: "string",
          required: false,
          defaultValue: "",
        },
        isBanned: { type: "boolean", required: false, defaultValue: false },
        wishlist: { type: "string[]", required: false, defaultValue: [] },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const rawRole = (user as Record<string, unknown>).role;
            // Public registration only allows 'user' or 'seller'; sellers always start as 'pending'
            if (rawRole === "seller") {
              return {
                data: {
                  ...user,
                  role: "seller",
                  sellerStatus: "pending",
                  isBanned: false,
                },
              };
            }
            return {
              data: {
                ...user,
                role: "user",
                sellerStatus: undefined,
                isBanned: false,
              },
            };
          },
        },
      },
    },
    plugins: [
      jwt({
        jwt: {
          expirationTime: "7d",
          definePayload: ({ user }) => {
            const u = user as Record<string, unknown>;
            return {
              id: user.id,
              email: user.email,
              name: user.name,
              role: (u.role as string) || "user",
              sellerStatus: (u.sellerStatus as string) || null,
            };
          },
        },
      }),
    ],
    advanced: {
      defaultCookieAttributes: {
        sameSite: env.nodeEnv === "production" ? "none" : "lax",
        secure: env.nodeEnv === "production",
      },
    },
  });
}

type AuthInstance = ReturnType<typeof createAuth>;
let authInstance: AuthInstance | null = null;

export function initAuth(db: Db): AuthInstance {
  if (!authInstance) {
    authInstance = createAuth(db);
  }
  return authInstance;
}

export function getAuth(): AuthInstance {
  if (!authInstance) {
    throw new Error("Auth not initialized. Call initAuth(db) first.");
  }
  return authInstance;
}
