"use strict";

/**
 * Imports data/kalki-products.csv into MongoDB.
 *
 * Creates the categories first, then upserts products by name + unit so
 * re-running never duplicates anything and never overwrites a price the owner
 * has since edited by hand.
 *
 * Usage:
 *   node scripts/import-products.js            # import
 *   node scripts/import-products.js --dry-run  # report only, no writes
 */

require("dotenv").config({ path: ".env.local" });
require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { MongoClient } = require("mongodb");

const ROOT = path.resolve(__dirname, "..");
const CSV_FILE = path.join(ROOT, "data", "kalki-products.csv");
const DRY_RUN = process.argv.includes("--dry-run");

const CATEGORY_NE = {
  Grocery: "किराना",
  "Oil & Ghee": "तेल र घ्यू",
  "Spices & Masala": "मसाला",
  "Packaged Food": "प्याकेज खानेकुरा",
  Biscuit: "बिस्कुट",
  Snacks: "खाजा",
  "Chocolate & Sweets": "चकलेट र मिठाई",
  Beverages: "पेय पदार्थ",
  "Sauces & Condiments": "सस र अचार",
  "Personal Care": "व्यक्तिगत हेरचाह",
  "Hair Care": "कपाल हेरचाह",
  "Household & Cleaning": "घरायसी र सफाई",
  "Puja Samagri": "पूजा सामग्री",
  General: "अन्य",
};

const CATEGORY_SLUG = {
  Grocery: "grocery",
  "Oil & Ghee": "oil-ghee",
  "Spices & Masala": "spices-masala",
  "Packaged Food": "packaged-food",
  Biscuit: "biscuit",
  Snacks: "snacks",
  "Chocolate & Sweets": "chocolate-sweets",
  Beverages: "beverages",
  "Sauces & Condiments": "sauces-condiments",
  "Personal Care": "personal-care",
  "Hair Care": "hair-care",
  "Household & Cleaning": "household-cleaning",
  "Puja Samagri": "puja-samagri",
  General: "general",
};

/** Minimal CSV reader: handles quotes, escaped quotes and commas in fields. */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  const source = text.replace(/^\uFEFF/, "");

  for (let index = 0; index < source.length; index++) {
    const char = source[index];

    if (quoted) {
      if (char === '"') {
        if (source[index + 1] === '"') {
          field += '"';
          index++;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (char === "\r") {
      // ignore, handled by \n
    } else {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((entry) => entry.some((cell) => cell.trim() !== ""));
}

function toRecords(rows) {
  const [header, ...body] = rows;
  return body.map((cells) => {
    const record = {};
    header.forEach((key, index) => {
      record[key.trim()] = (cells[index] ?? "").trim();
    });
    return record;
  });
}

async function main() {
  if (!fs.existsSync(CSV_FILE)) {
    throw new Error(
      `Missing ${path.relative(ROOT, CSV_FILE)}. Run: node scripts/build-product-import.js`
    );
  }

  const records = toRecords(parseCsv(fs.readFileSync(CSV_FILE, "utf8")));

  const products = records
    .map((record) => ({
      name_en: record.name_en,
      unit: record.unit,
      price: Math.round(Number(record.price)),
      category: record.category,
      inStock: record.in_stock !== "false",
      stockCount: record.stock_qty === "" ? null : Number(record.stock_qty),
    }))
    .filter((product) => product.name_en && product.unit && Number.isFinite(product.price));

  const skipped = records.length - products.length;
  if (skipped > 0) console.warn(`Skipped ${skipped} malformed rows.`);

  const categoryNames = [...new Set(products.map((product) => product.category))].sort();

  console.log(`CSV      : ${path.relative(ROOT, CSV_FILE)}`);
  console.log(`Products : ${products.length}`);
  console.log(`Categories: ${categoryNames.length}`);
  console.log(`Mode     : ${DRY_RUN ? "dry run (no writes)" : "import"}`);
  console.log("");

  if (DRY_RUN) {
    for (const name of categoryNames) {
      const count = products.filter((product) => product.category === name).length;
      console.log(`  ${name.padEnd(22)} ${String(count).padStart(3)}`);
    }
    return;
  }

  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is not set (check .env.local)");

  const client = new MongoClient(uri);
  await client.connect();

  const db = client.db(process.env.MONGO_DB_NAME || "kalki-store");
  const categories = db.collection("categories");
  const productCollection = db.collection("products");
  const now = new Date();

  // --- Categories ---------------------------------------------------------
  const categoryIds = new Map();

  for (const [index, name] of categoryNames.entries()) {
    const slug = CATEGORY_SLUG[name] ?? name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const existing = await categories.findOne({ slug });

    if (existing) {
      categoryIds.set(name, existing._id);
      continue;
    }

    const result = await categories.insertOne({
      name_en: name,
      name_ne: CATEGORY_NE[name] ?? "",
      slug,
      imageUrl: "",
      sortOrder: index + 1,
      active: true,
      createdAt: now,
      updatedAt: now,
    });
    categoryIds.set(name, result.insertedId);
  }

  console.log(`Categories ready: ${categoryIds.size}`);

  // --- Products -----------------------------------------------------------
  let inserted = 0;
  let linked = 0;
  let unchanged = 0;

  for (const product of products) {
    const categoryId = categoryIds.get(product.category) ?? null;

    // Identity is name + unit: the same product sold loose and by the box are
    // two separate SKUs and must stay separate.
    const filter = { name_en: product.name_en, unit: product.unit };

    const existing = await productCollection.findOne(filter, {
      projection: { _id: 1, categoryId: 1 },
    });

    if (!existing) {
      await productCollection.insertOne({
        name_en: product.name_en,
        name_ne: "",
        description_en: "",
        description_ne: "",
        categoryId,
        price: product.price,
        unit: product.unit,
        imageUrl: "",
        inStock: product.inStock,
        stockCount: product.stockCount,
        featured: false,
        sortOrder: 0,
        active: true,
        createdAt: now,
        updatedAt: now,
      });
      inserted++;
      continue;
    }

    // Only attach the category when it is missing — never overwrite a price or
    // stock flag the owner has since edited in the admin panel.
    const currentCategory = existing.categoryId ? String(existing.categoryId) : null;
    if (categoryId && currentCategory !== String(categoryId)) {
      await productCollection.updateOne(
        { _id: existing._id },
        { $set: { categoryId, updatedAt: now } }
      );
      linked++;
    } else {
      unchanged++;
    }
  }

  console.log(`Inserted : ${inserted}`);
  console.log(`Categorised: ${linked}`);
  console.log(`Unchanged: ${unchanged}`);
  console.log("");
  console.log(`Total products in database: ${await productCollection.countDocuments()}`);

  await client.close();
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
