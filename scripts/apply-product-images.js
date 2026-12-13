"use strict";

/**
 * Writes the image paths from `data/product_images_log.csv` onto the matching
 * products in MongoDB.
 *
 * Matching is on `name_en` because that is what the log records and what the
 * catalog import uses as its identity. Only `imageUrl` is touched - no price,
 * stock or category is ever changed by this script.
 *
 * The log is the source of truth: an entry of `NOT_FOUND` is ignored, so a
 * product keeps whatever image it already has rather than being cleared.
 * Entries written by the Cloudinary stage are full URLs and are linked without
 * touching the disk.
 *
 * Products that already have an image are left alone, because this script is
 * the recovery path for a fresh import - re-running it must never replace a
 * Cloudinary URL with a local path. Pass `--force` to overwrite deliberately.
 *
 * Usage:
 *   node scripts/apply-product-images.js --dry-run
 *   node scripts/apply-product-images.js
 *   node scripts/apply-product-images.js --force
 */

require("dotenv").config({ path: ".env.local" });
require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { readCsvFile } = require("./lib/csv");

const ROOT = path.resolve(__dirname, "..");
const LOG_FILE = path.join(ROOT, "data", "product_images_log.csv");
const DRY_RUN = process.argv.includes("--dry-run");
const FORCE = process.argv.includes("--force");

/** True for an image that is already hosted somewhere (Cloudinary, CDN). */
function isRemote(imagePath) {
  return /^https?:\/\//i.test(String(imagePath || ""));
}

async function main() {
  if (!fs.existsSync(LOG_FILE)) {
    console.error(`Missing log: ${path.relative(ROOT, LOG_FILE)}`);
    console.error("Run `node scripts/fetch-product-images.js` first.");
    process.exit(1);
  }

  const rows = readCsvFile(LOG_FILE).filter(
    (row) => row.image_path && row.image_path !== "NOT_FOUND"
  );

  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGO_URI is not set.");
    process.exit(1);
  }

  const { MongoClient } = require("mongodb");
  const client = new MongoClient(uri);
  await client.connect();
  const products = client.db().collection("products");

  console.log(`Log      : ${path.relative(ROOT, LOG_FILE)}`);
  console.log(`Entries  : ${rows.length}`);
  console.log(`Mode     : ${DRY_RUN ? "dry run (no writes)" : "write"}`);
  console.log("");

  let updated = 0;
  const unmatched = [];

  const EMPTY_IMAGE = {
    $or: [{ imageUrl: { $exists: false } }, { imageUrl: "" }, { imageUrl: null }],
  };

  for (const row of rows) {
    // Guard against a stale log pointing at a file that is no longer there. A
    // URL (the Cloudinary stage) needs no such check.
    if (!isRemote(row.image_path)) {
      const diskPath = path.join(ROOT, "public", row.image_path.replace(/^\//, ""));
      if (!fs.existsSync(diskPath)) {
        unmatched.push(`${row.product_name} (file missing)`);
        continue;
      }
    }

    const filter = FORCE ? { name_en: row.product_name } : { name_en: row.product_name, ...EMPTY_IMAGE };

    if (DRY_RUN) {
      const exists = await products.countDocuments(filter);
      if (exists === 0) unmatched.push(row.product_name);
      else updated += 1;
      continue;
    }

    const result = await products.updateOne(filter, {
      $set: { imageUrl: row.image_path, updatedAt: new Date() },
    });

    if (result.matchedCount === 0) unmatched.push(row.product_name);
    else if (result.modifiedCount > 0) updated += 1;
  }

  console.log(`Linked  : ${updated}`);
  if (unmatched.length > 0) {
    console.log(`Skipped : ${unmatched.length}`);
    for (const name of unmatched) console.log(`  - ${name}`);
  }

  await client.close();
}

main().catch((error) => {
  console.error("Fatal:", error.message);
  process.exit(1);
});
