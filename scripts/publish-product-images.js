"use strict";

/**
 * Stage 2 and 3 of the product-image pipeline: compress a downloaded photo,
 * upload it to Cloudinary and point the product at it.
 *
 * Stage 1 (`fetch-product-images.js --pending`) only downloads files and
 * records them in `data/product_images_log.csv`. This script is what makes a
 * downloaded file visible in the shop:
 *
 *   public/images/products/<name>.jpg     (or the path in the log)
 *        -> sharp: WebP, <= 1000 px, quality 78
 *        -> Cloudinary: kalki-store/products/<slug>
 *        -> products.imageUrl = https://res.cloudinary.com/...
 *
 * Why Cloudinary and not the repository: the container filesystem is thrown
 * away on every deploy, so a file that exists only in the image would vanish on
 * the next upload. The 437 catalogue photos predate this flow and stay local on
 * purpose - moving them would consume the free plan's bandwidth quota.
 *
 * Guarantees:
 *   - `imageUrl` is written only after Cloudinary answers with a URL, so a
 *     failed upload never leaves a product pointing at nothing;
 *   - re-running overwrites the same public_id, so a retry cannot create
 *     duplicate assets;
 *   - the public_id also carries the last 6 characters of the product _id,
 *     because a catalogue may hold the same name twice ("Kacho Badam" exists
 *     as 100 g, 200 g, 500 g and 1 kg) and a name-only slug would make three
 *     products silently overwrite one shared asset;
 *   - products that already have an image are skipped, so Ctrl-C is safe;
 *   - the local file is moved to `data/published-images/` (gitignored) once the
 *     database is updated, keeping the container and the repo lean.
 *
 * Usage:
 *   node scripts/publish-product-images.js --dry-run
 *   node scripts/publish-product-images.js
 *   node scripts/publish-product-images.js --limit=5 --max=1200 --quality=80
 */

require("dotenv").config({ path: ".env.local", quiet: true });
require("dotenv").config({ quiet: true });

const fs = require("fs");
const path = require("path");
const { readCsvFile, writeCsvFile } = require("./lib/csv");
const {
  ROOT,
  PRODUCT_IMAGE_DIR,
  publicPathFor,
  localCandidatesFor,
  slugify,
  toWebp,
  uploadBuffer,
  sourceSlug,
  DEFAULT_MAX_EDGE,
  DEFAULT_QUALITY,
} = require("./lib/imagePipeline");

const LOG_FILE = path.join(ROOT, "data", "product_images_log.csv");
const REPORT_FILE = path.join(ROOT, "data", "image_publish_report.csv");
const ARCHIVE_DIR = path.join(ROOT, "data", "published-images");
const REPORT_HEADER = [
  "product_name",
  "category",
  "status",
  "source",
  "local_file",
  "cloudinary_url",
  "bytes_before",
  "bytes_after",
  "width",
  "height",
  "note",
];

const argv = process.argv.slice(2);
const argValue = (name, fallback) => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.split("=").slice(1).join("=") : fallback;
};
const DRY_RUN = argv.includes("--dry-run");
const LIMIT = Number(argValue("limit", "0")) || 0;
const MAX_EDGE = Number(argValue("max", DEFAULT_MAX_EDGE)) || DEFAULT_MAX_EDGE;
const QUALITY = Number(argValue("quality", DEFAULT_QUALITY)) || DEFAULT_QUALITY;

/** Appends one row to the log, keeping it an append-only ledger. */
function appendLog(row) {
  const cell = (value) => {
    const text = String(value ?? "");
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const line = `${[row.product_name, row.image_path, row.source].map(cell).join(",")}\n`;
  fs.appendFileSync(LOG_FILE, line, "utf8");
}

/**
 * The log is append-only, so the last usable row for a product is its current
 * state. `NOT_FOUND` rows are ignored: they mean "tried and failed", not
 * "this product has no photo".
 */
function loadLog() {
  const index = new Map();
  if (!fs.existsSync(LOG_FILE)) return index;
  for (const row of readCsvFile(LOG_FILE)) {
    if (!row.product_name || !row.image_path || row.image_path === "NOT_FOUND") continue;
    index.set(row.product_name, row);
  }
  return index;
}

/**
 * The photo for this product: the file the log points at when it still exists,
 * otherwise any file the fetcher saved under the product's stem. The second
 * case covers a run where the log was truncated but the download survived.
 */
function resolveLocalFile(name, logRow) {
  const fromLog = logRow ? publicPathFor(logRow.image_path) : null;
  if (fromLog && fs.existsSync(fromLog)) return fromLog;
  const candidates = localCandidatesFor(name);
  return candidates[0] || null;
}

/**
 * Moves a published file out of the container image.
 *
 * Two guards matter more than the move itself:
 *   - a file may still be the `imageUrl` of another product. The catalogue has
 *     repeated names ("Kacho Badam" 100 g / 200 g / 500 g / 1 kg), and picking
 *     the wrong sibling would delete a live image;
 *   - Windows locks a file for a moment after the upload stream closes, so a
 *     single EBUSY is retried before it is reported.
 *
 * Returns null on success, or a short note for the report.
 */
async function archiveLocalFile(file, products) {
  const webPath = `/${path
    .relative(path.join(ROOT, "public"), file)
    .split(path.sep)
    .join("/")}`;

  const stillUsed = await products.countDocuments({ imageUrl: webPath });
  if (stillUsed > 0) return `kept: still used by ${stillUsed} product(s)`;

  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      fs.mkdirSync(ARCHIVE_DIR, { recursive: true });
      fs.renameSync(file, path.join(ARCHIVE_DIR, path.basename(file)));
      return null;
    } catch (error) {
      if (attempt === 3) return `move failed: ${error.code || error.message}`;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250 * (attempt + 1));
    }
  }
  return null;
}

/** Public id is the slug plus a short, stable suffix from the document id. */
function publicIdFor(product) {
  return `${slugify(product.name_en)}-${String(product._id).slice(-6)}`;
}

async function main() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGO_URI is not set. Add it to .env.local first.");
    process.exit(1);
  }
  if (!DRY_RUN && !process.env.CLOUDINARY_CLOUD_NAME) {
    console.error("CLOUDINARY_CLOUD_NAME is not set. Add the Cloudinary keys to .env.local.");
    process.exit(1);
  }

  const { MongoClient } = require("mongodb");
  const client = new MongoClient(uri);
  await client.connect();
  const products = client.db(process.env.MONGO_DB_NAME || "kalki-store").collection("products");

  const query = {
    $or: [{ imageUrl: { $exists: false } }, { imageUrl: "" }, { imageUrl: null }],
  };
  let pending = await products
    .find(query)
    .project({ name_en: 1, categoryId: 1 })
    .sort({ name_en: 1 })
    .toArray();
  if (LIMIT > 0) pending = pending.slice(0, LIMIT);

  // Category names live in their own collection; the report is more readable
  // with "Spices & Masala" than with an ObjectId.
  const categoryById = new Map();
  for (const doc of await client.db(process.env.MONGO_DB_NAME || "kalki-store").collection("categories").find({}).project({ name_en: 1 }).toArray()) {
    categoryById.set(String(doc._id), doc.name_en || "");
  }

  const log = loadLog();

  console.log(`Pending  : ${pending.length} products without an image`);
  console.log(`Source   : ${path.relative(ROOT, PRODUCT_IMAGE_DIR)} + log`);
  console.log(`Target   : Cloudinary kalki-store/products (WebP <= ${MAX_EDGE}px, q${QUALITY})`);
  console.log(`Mode     : ${DRY_RUN ? "dry run (no uploads, no writes)" : "upload + write"}`);
  console.log("");

  const report = [];
  let published = 0;
  let noFile = 0;
  let failed = 0;
  let beforeBytes = 0;
  let afterBytes = 0;

  for (const [index, product] of pending.entries()) {
    const name = product.name_en;
    const category = categoryById.get(String(product.categoryId)) || "";
    const label = `[${index + 1}/${pending.length}] ${name}`;
    const base = { product_name: name, category };

    const logRow = log.get(name);
    const file = resolveLocalFile(name, logRow);
    if (!file) {
      noFile += 1;
      report.push({ ...base, status: "no_local_file", source: "", local_file: "", note: "run images:fetch-pending" });
      console.log(`${label} - no local file, skipped`);
      continue;
    }

    let compressed;
    try {
      compressed = await toWebp(file, { maxEdge: MAX_EDGE, quality: QUALITY });
    } catch (error) {
      failed += 1;
      report.push({ ...base, status: "compress_failed", local_file: path.relative(ROOT, file), note: error.message });
      console.log(`${label} - compress failed (${error.message})`);
      continue;
    }

    const source = sourceSlug(logRow ? logRow.source : "manual");
    const bytesBefore = fs.statSync(file).size;

    if (DRY_RUN) {
      beforeBytes += bytesBefore;
      afterBytes += compressed.buffer.length;
      report.push({
        ...base,
        status: "dry_run",
        source,
        local_file: path.relative(ROOT, file),
        cloudinary_url: "",
        bytes_before: bytesBefore,
        bytes_after: compressed.buffer.length,
        width: compressed.width,
        height: compressed.height,
      });
      console.log(
        `${label} - would upload ${(bytesBefore / 1024).toFixed(0)} KB -> ${(
          compressed.buffer.length / 1024
        ).toFixed(0)} KB webp`
      );
      continue;
    }

    let result;
    try {
      result = await uploadBuffer(compressed.buffer, { publicId: publicIdFor(product) });
    } catch (error) {
      failed += 1;
      report.push({ ...base, status: "upload_failed", source, local_file: path.relative(ROOT, file), note: error.message });
      console.log(`${label} - upload failed (${error.message})`);
      continue;
    }

    const url = result.secure_url;

    // Database first, so a crash can never leave a product with no image when
    // the photo is already sitting on Cloudinary and can be linked by hand.
    await products.updateOne(
      { _id: product._id },
      { $set: { imageUrl: url, imageSource: source, imageUploadedAt: new Date(), updatedAt: new Date() } }
    );

    appendLog({ product_name: name, image_path: url, source: `Cloudinary (${source})` });
    const archived = await archiveLocalFile(file, products);

    published += 1;
    beforeBytes += bytesBefore;
    afterBytes += compressed.buffer.length;
    report.push({
      ...base,
      status: "published",
      source,
      local_file: path.relative(ROOT, file),
      cloudinary_url: url,
      bytes_before: bytesBefore,
      bytes_after: compressed.buffer.length,
      width: compressed.width,
      height: compressed.height,
      note: typeof archived === "string" ? archived : "",
    });
    console.log(
      `${label} - ok ${(bytesBefore / 1024).toFixed(0)} KB -> ${(compressed.buffer.length / 1024).toFixed(
        0
      )} KB  ${url}`
    );
  }

  // A dry run must not overwrite the report of the last real run.
  if (!DRY_RUN) {
    writeCsvFile(REPORT_FILE, REPORT_HEADER, report);
  } else {
    writeCsvFile(path.join(ROOT, "data", "image_publish_dry_run.csv"), REPORT_HEADER, report);
  }

  console.log("");
  console.log(`Published: ${published}`);
  console.log(`No file  : ${noFile}`);
  console.log(`Failed   : ${failed}`);
  if (beforeBytes > 0) {
    console.log(
      `Bytes    : ${(beforeBytes / 1024 / 1024).toFixed(2)} MB -> ${(
        afterBytes / 1024 / 1024
      ).toFixed(2)} MB (${(100 - (afterBytes / Math.max(beforeBytes, 1)) * 100).toFixed(0)}% smaller)`
    );
  }
  console.log(`Report   : ${path.relative(ROOT, REPORT_FILE)}`);

  await client.close();
}

main().catch((error) => {
  console.error("Fatal:", error.message);
  process.exit(1);
});
