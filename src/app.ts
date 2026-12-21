import cors from "cors";
import express from "express";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware.js";
import { aiRoutes } from "./modules/ai/ai.route.js";
import { analyticsRoutes } from "./modules/analytics/analytics.route.js";
import { categoryRoutes } from "./modules/categories/category.route.js";
import { listingRoutes } from "./modules/listings/listing.route.js";
import { orderRoutes } from "./modules/orders/order.route.js";
import { paymentRoutes } from "./modules/payments/payment.route.js";
import { reviewRoutes } from "./modules/reviews/review.route.js";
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

  app.get("/", (_req, res) => {
    res.json({ success: true, message: "Bechedaw API is running" });
  });

  app.get("/api/v1/health", (_req, res) => {
    res.json({ success: true, message: "Bechedaw API is running" });
  });

  app.use("/api/v1", async (_req, _res, next) => {
    try {
      await connectDB();
      next();
    } catch (err) {
      next(err);
    }
  });

  app.use("/api/v1/users", userRoutes);
  app.use("/api/v1/categories", categoryRoutes);
  app.use("/api/v1/seller-applications", sellerApplicationRoutes);
  app.use("/api/v1/listings", listingRoutes);
  app.use("/api/v1/orders", orderRoutes);
  app.use("/api/v1/payments", paymentRoutes);
  app.use("/api/v1/reviews", reviewRoutes);
  app.use("/api/v1/analytics", analyticsRoutes);
  app.use("/api/v1/ai", aiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
