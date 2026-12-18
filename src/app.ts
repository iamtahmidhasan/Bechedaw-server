import { toNodeHandler } from "better-auth/node";
import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { auth } from "./lib/auth.js";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware.js";
import { userRoutes } from "./modules/users/user.route.js";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
    }),
  );

  app.all("/api/auth/*splat", toNodeHandler(auth));

  app.use(express.json());

  app.get("/api/v1/health", (_req, res) => {
    res.json({ success: true, message: "Bechedaw API is running" });
  });

  app.use("/api/v1/users", userRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
