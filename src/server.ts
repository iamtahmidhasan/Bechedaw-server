import { createApp } from "./app.js";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";

const app = createApp();

export default app;

if (!process.env.VERCEL) {
  connectDB()
    .then(() => {
      app.listen(env.port, () => {
        console.log(`Server running on http://localhost:${env.port}`);
      });
    })
    .catch((err) => {
      console.error("Server failed to start:", err);
      process.exit(1);
    });
}
