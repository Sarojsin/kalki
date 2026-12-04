require("dotenv").config({ path: ".env.local" });
require("dotenv").config();

const { MongoClient } = require("mongodb");
const bcrypt = require("bcryptjs");

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is not set (check .env.local)");

  const email = (process.argv[2] || "").trim().toLowerCase();
  const password = process.argv[3] || "";

  if (!email || password.length < 12) {
    throw new Error(
      "Usage: node scripts/set-admin-password.js <email> <new-password>\nPassword must be at least 12 characters."
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(process.env.MONGO_DB_NAME || "kalki-store");

  const result = await db.collection("users").updateOne(
    { email },
    { $set: { passwordHash, updatedAt: new Date() } }
  );

  if (result.matchedCount === 0) {
    throw new Error(`No admin account found for ${email}`);
  }

  console.log(`Password updated for ${email}`);
  await client.close();
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
