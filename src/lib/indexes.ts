import { getDb } from "./db";
import { logger } from "./logger";

let ensured: Promise<void> | null = null;

/**
 * Creates every index the application relies on. Safe to call repeatedly;
 * guarded by a process-level promise so it runs at most once per instance.
 */
export function ensureIndexes(): Promise<void> {
  if (ensured) return ensured;
  ensured = run().catch((error) => {
    ensured = null;
    throw error;
  });
  return ensured;
}

async function run(): Promise<void> {
  const db = await getDb();

  await Promise.all([
    db.collection("users").createIndex({ email: 1 }, { unique: true }),

    db
      .collection("orders")
      .createIndex({ orderNumber: 1 }, { unique: true }),
    db
      .collection("orders")
      .createIndex({ accessTokenHash: 1 }, { unique: true }),
    db
      .collection("orders")
      .createIndex(
        { idempotencyKey: 1 },
        { unique: true, sparse: true }
      ),
    db.collection("orders").createIndex({ createdAt: -1 }),
    // Customer order data is temporary: auto-delete 7 days after creation.
    db.collection("orders").createIndex(
      { createdAt: 1 },
      { expireAfterSeconds: 7 * 24 * 60 * 60 }
    ),
    db.collection("orders").createIndex({ status: 1, createdAt: -1 }),
    db
      .collection("orders")
      .createIndex(
        { "notifications.status": 1, createdAt: -1 },
        { sparse: true }
      ),

    db.collection("products").createIndex({ categoryId: 1, active: 1 }),
    db.collection("products").createIndex({ featured: 1, active: 1 }),
    // Sale products: the home page asks for active sales that have not ended.
    db.collection("sales").createIndex({ active: 1, saleEndsAt: 1 }),
    // Sparse: a product imported before the slug backfill is still valid, but
    // two products can never share one URL. The explicit name must match the
    // one scripts/backfill-product-slugs.js creates, or MongoDB treats them as
    // two different indexes and refuses the second.
    db
      .collection("products")
      .createIndex(
        { slug: 1 },
        { unique: true, sparse: true, name: "slug_unique" }
      ),
    db
      .collection("categories")
      .createIndex({ slug: 1 }, { unique: true }),
    db.collection("categories").createIndex({ sortOrder: 1 }),

    db
      .collection("rateLimits")
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]);

  logger.info("indexes.ensured");
}
