import dotenv from "dotenv";

dotenv.config();

export const env = {
  port: Number(process.env.PORT),
  nodeEnv: process.env.NODE_ENV,
  clientUrl: process.env.CLIENT_URL,
  authUrl: process.env.AUTH_URL || process.env.CLIENT_URL,
  databaseUrl: process.env.DATABASE_URL,
  dbName: process.env.DB_NAME || "bechedaw",
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || "",
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || "",
  geminiApiKey: process.env.GEMINI_API_KEY || "",
};
