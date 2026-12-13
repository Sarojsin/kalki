"use strict";

/**
 * Backfills a clean URL slug on every product: name + unit, deduplicated.
 *
 * Safe to re-run. A product that already has a slug keeps it - changing a live
 * URL would discard its rankings and any link a customer already saved. Run it
 * after a catalogue import:
 *
 *   npm run products:slugs
 *   npm run products:slugs -- --dry-run
 *   npm run products:slugs -- --index      # also create the unique index
 */

require("dotenv").config({ path: ".env.local", quiet: true });
const { MongoClient } = require("mongodb");

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const option = (name, fallback) => {
  const found = args.find((arg) => arg.startsWith(`--${name}=`));
  return found ? found.slice(name.length + 3) : fallback;
};

const DRY_RUN = flag("dry-run");
const CREATE_INDEX = flag("index");

/** Mirrors src/lib/productSlug.ts; kept in JS so the script runs without a build. */
function slugifyProduct(name, unit = "") {
  const slug = `${name} ${unit}`
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 80)
    .replace(/-+$/, "");
  return slug || "product";
}

(async () => {
  const client = new MongoClient(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 9000,
  });
  await client.connect();
  const db = client.db(process.env.MONGO_DB_NAME || "kalki-store");
  const products = db.collection("products");

  // Existing slugs are reserved first so a new one can never take them over.
  const taken = new Set(
    (await products
      .find({ slug: { $type: "string", $ne: "" } })
      .project({ slug: 1 })
      .toArray())
      .map((doc) => doc.slug)
  );

  const pending = await products
    .find({ $or: [{ slug: { $exists: false } }, { slug: "" }, { slug: null }] })
    .sort({ _id: 1 })
    .project({ name_en: 1, unit: 1 })
    .toArray();

  console.log(`products without a slug: ${pending.length} (already taken: ${taken.size})`);

  let assigned = 0;
  for (const product of pending) {
    const base = slugifyProduct(product.name_en || "", product.unit || "");
    let candidate = base;
    for (let attempt = 2; taken.has(candidate); attempt += 1) {
      candidate = `${base}-${attempt}`;
    }
    taken.add(candidate);

    if (!DRY_RUN) {
      await products.updateOne(
        { _id: product._id },
        { $set: { slug: candidate, updatedAt: new Date() } }
      );
    }
    assigned += 1;
    if (assigned <= 10 || assigned % 100 === 0) {
      console.log(`  ${product.name_en} ${product.unit || ""} -> ${candidate}`);
    }
  }

  console.log(DRY_RUN ? `would assign: ${assigned}` : `assigned: ${assigned}`);

  if (CREATE_INDEX && !DRY_RUN) {
    // Sparse: a document without a slug is still valid, but two equal slugs are not.
    await products.createIndex(
      { slug: 1 },
      { unique: true, sparse: true, name: "slug_unique" }
    );
    console.log("unique slug index ensured");
  }

  console.log(`total with slug: ${await products.countDocuments({ slug: { $type: "string", $ne: "" } })}`);
  await client.close();
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
