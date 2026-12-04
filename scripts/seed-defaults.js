require("dotenv").config({ path: ".env.local" });
require("dotenv").config();

const { MongoClient } = require("mongodb");

const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

function defaultStoreHours() {
  const days = {};
  for (const day of WEEKDAYS) {
    days[day] = { open: "07:00", close: "21:00", closed: false };
  }
  return { timezone: "Asia/Kathmandu", days };
}

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is not set (check .env.local)");

  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(process.env.MONGO_DB_NAME || "kalki-store");
  const settings = db.collection("settings");
  const now = new Date();

  // Only insert when missing so re-running never overwrites owner edits.
  await settings.updateOne(
    { _id: "delivery" },
    {
      $setOnInsert: {
        maxRadiusKm: 8,
        tiers: [
          { upToKm: 2, fee: 30 },
          { upToKm: 5, fee: 60 },
          { upToKm: 8, fee: 100 },
        ],
        freeDeliveryAbove: 1500,
        manuallyClosed: false,
        storeHours: defaultStoreHours(),
        createdAt: now,
        updatedAt: now,
      },
    },
    { upsert: true }
  );

  await settings.updateOne(
    { _id: "payment" },
    {
      $setOnInsert: {
        codEnabled: true,
        paymentQrs: [],
        createdAt: now,
        updatedAt: now,
      },
    },
    { upsert: true }
  );

  await settings.updateOne(
    { _id: "notifications" },
    {
      $setOnInsert: {
        ownerAlertEmail: process.env.OWNER_ALERT_EMAIL || "",
        telegramEnabled: true,
        emailEnabled: true,
        createdAt: now,
        updatedAt: now,
      },
    },
    { upsert: true }
  );

  // Indexes — best effort; re-runs or existing data may conflict.
  await Promise.all([
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("orders").createIndex({ orderNumber: 1 }, { unique: true }),
    db.collection("orders").createIndex({ accessTokenHash: 1 }, { unique: true }),
    db.collection("orders").createIndex({ idempotencyKey: 1 }, { unique: true, sparse: true }),
    db.collection("orders").createIndex({ createdAt: -1 }),
    db.collection("orders").createIndex({ status: 1, createdAt: -1 }),
    db.collection("categories").createIndex({ slug: 1 }, { unique: true }),
    db.collection("products").createIndex({ categoryId: 1, active: 1 }),
    db.collection("rateLimits").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]).catch((error) => {
    console.warn("Index creation warning (may already exist or conflict with existing data):", error.message);
  });

  console.log("Default settings and indexes are ready.");
  await client.close();
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
