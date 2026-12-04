require("dotenv").config({ path: ".env.local" });
require("dotenv").config();

const { MongoClient } = require("mongodb");
const bcrypt = require("bcryptjs");

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is not set (check .env.local)");

  const email = (process.argv[2] || process.env.ADMIN_EMAIL || "")
    .trim()
    .toLowerCase();
  const password = process.argv[3] || process.env.ADMIN_PASSWORD || "";

  if (!email) {
    throw new Error(
      "Usage: node scripts/seed-admin.js <email> <password>\nOr set ADMIN_EMAIL and ADMIN_PASSWORD."
    );
  }
  if (password.length < 12) {
    throw new Error("Admin password must be at least 12 characters.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const now = new Date();

  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(process.env.MONGO_DB_NAME || "kalki-store");

  await db.collection("users").createIndex({ email: 1 }, { unique: true });

  await db.collection("users").updateOne(
    { email },
    {
      $set: {
        email,
        passwordHash,
        role: "admin",
        updatedAt: now,
      },
      $setOnInsert: {
        name: "Owner",
        createdAt: now,
      },
    },
    { upsert: true }
  );

  console.log(`Admin account ready: ${email}`);
  console.log("Remove ADMIN_EMAIL / ADMIN_PASSWORD from .env.local once seeded.");

  await client.close();
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
