import { createApp } from "./app.js";
import { closeDB, connectDB } from "./config/db.js";
import { env } from "./config/env.js";
import { initAuth } from "./lib/auth.js";

async function bootstrap() {
  try {
    const db = await connectDB();
    initAuth(db);

    const app = createApp();
    const server = app.listen(env.port, () => {
      console.log(`Bechedaw server running on http://localhost:${env.port}`);
    });

    const shutdown = async () => {
      console.log("Shutting down server...");
      server.close(async () => {
        await closeDB();
        process.exit(0);
      });
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

bootstrap();
