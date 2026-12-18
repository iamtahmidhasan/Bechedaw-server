import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware.js";
import { categoryRoutes } from "./modules/categories/category.route.js";
import { listingRoutes } from "./modules/listings/listing.route.js";
import { sellerApplicationRoutes } from "./modules/sellerApplications/sellerApp.route.js";
import { userRoutes } from "./modules/users/user.route.js";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
    }),
  );

  app.use(express.json());

  app.get("/api/v1/health", (_req, res) => {
    res.json({ success: true, message: "Bechedaw API is running" });
  });

  app.use("/api/v1/users", userRoutes);
  app.use("/api/v1/categories", categoryRoutes);
  app.use("/api/v1/seller-applications", sellerApplicationRoutes);
  app.use("/api/v1/listings", listingRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
