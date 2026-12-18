import { toNodeHandler } from "better-auth/node";
import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { getAuth } from "./lib/auth.js";
import {
  globalErrorHandler,
  notFoundHandler,
} from "./middlewares/error.middleware.js";
import { userRoutes } from "./modules/users/user.route.js";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);

  app.use(
    cors({
      origin: [env.clientUrl],
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    }),
  );

  // Mount BetterAuth before express.json()
  app.all("/api/auth/*splat", toNodeHandler(getAuth()));

  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true }));

  app.get("/api/v1/health", (_req, res) => {
    res.status(200).json({
      success: true,
      message: "Bechedaw API is running",
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/api/v1/users", userRoutes);

  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  return app;
}
