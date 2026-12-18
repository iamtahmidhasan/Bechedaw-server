import { closeDB, collections, connectDB } from "../config/db.js";
import { initAuth } from "../lib/auth.js";

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || "admin@bechedaw.com";
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || "Admin1234";
const ADMIN_NAME = process.env.SEED_ADMIN_NAME || "Bechedaw Admin";

async function seedAdmin() {
  const db = await connectDB();
  const auth = initAuth(db);

  try {
    const existing = await collections.users().findOne({ email: ADMIN_EMAIL });
    if (existing) {
      await collections.users().updateOne(
        { email: ADMIN_EMAIL },
        {
          $set: {
            role: "admin",
            isBanned: false,
            updatedAt: new Date(),
          },
        },
      );
      console.log(`Admin account ensured for ${ADMIN_EMAIL}`);
      return;
    }

    await auth.api.signUpEmail({
      body: {
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
      },
    });

    await collections.users().updateOne(
      { email: ADMIN_EMAIL },
      {
        $set: {
          role: "admin",
          isBanned: false,
          updatedAt: new Date(),
        },
      },
    );

    console.log(`Admin account created: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
  } finally {
    await closeDB();
  }
}

seedAdmin().catch((err) => {
  console.error("Failed to seed admin:", err);
  process.exit(1);
});
