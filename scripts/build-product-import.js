"use strict";

/**
 * Turns the shop's Excel master sheet into an import-ready product list.
 *
 * Reads `Kalki Departmental Stores .xlsx`, keeps only the product master
 * (Sheet14) as the source of truth, backfills codes that only appear on the
 * clean companion sheets, and writes two files:
 *
 *   data/kalki-products.csv  - sellable catalog, one row per product
 *   data/needs-review.csv    - everything held back, with a reason
 *
 * Nothing is deleted from the source workbook; questionable rows are moved to
 * the review file so the owner can decide on them by hand.
 *
 * Usage: node scripts/build-product-import.js [path-to-xlsx]
 */

const fs = require("fs");
const path = require("path");
const { readWorkbook, toMatrix } = require("./lib/xlsx");

const ROOT = path.resolve(__dirname, "..");
const SOURCE = process.argv[2] || path.join(ROOT, "Kalki Departmental Stores .xlsx");
const OUT_DIR = path.join(ROOT, "data");

// ---------------------------------------------------------------------------
// Reference data
// ---------------------------------------------------------------------------

const SKIP_NAME = /\b(test|demo|sample|dummy)\b|^product ?code$|^productname$|^product name$/i;

const TOBACCO_RAW = new Set(["cigarette", "gutka", "khaini", "surti", "tobacco"]);

/**
 * The sheet uses 88 free-text category spellings. They collapse into these
 * public categories. Keys are lowercased and whitespace-normalised.
 */
const CATEGORY_RULES = [
  ["Oil & Ghee", ["oil", "ghee"]],
  ["Spices & Masala", ["masala", "khursani dhulo", "rayo"]],
  ["Packaged Food", ["noodles", "pasta", "chowmein", "soup"]],
  ["Biscuit", ["biscuit", "cookie", "cookies"]],
  ["Chocolate & Sweets", ["chocolate", "sweets"]],
  [
    "Beverages",
    ["drinks", "drink powder", "juice", "energy drink", "coffee", "tea"],
  ],
  ["Sauces & Condiments", ["ketchup", "sauce", "jam", "vinegar"]],
  ["Hair Care", ["shampoo", "conditioner", "hair oil"]],
  [
    "Personal Care",
    [
      "soap",
      "face wash",
      "skin care",
      "lotion",
      "vaseline",
      "shaving item",
      "shave",
      "lip balm",
      "sanitary",
      "tussue",
      "tissue",
      "toothpaste",
      "tooth brush",
      "paste",
      "pitambari",
      "room freshner",
      "room freshener",
    ],
  ],
  [
    "Household & Cleaning",
    [
      "surff",
      "surf",
      "detergent",
      "cleaning liquid",
      "dish soap",
      "liquid",
      "kitchen item",
      "battery",
    ],
  ],
  [
    "Grocery",
    [
      "grocery item",
      "dal",
      "rice",
      "chiura",
      "shakar",
      "chini",
      "misri",
      "badam",
      "nariwol",
      "soan papad",
      "papad",
      "dry fruits",
      "oats",
      "cornflakes",
      "powder",
      "honey",
      "shabhudhana",
      "gedagudi",
      "fish",
      "dairy product",
      "dairy item",
    ],
  ],
  [
    "Snacks",
    [
      "chips",
      "snacks",
      "dalmoth",
      "dalmot",
      "puff",
      "chocos",
      "chew gum",
      "pachak",
      "chabenprash",
    ],
  ],
];

const CATEGORY_LOOKUP = new Map();
for (const [target, keys] of CATEGORY_RULES) {
  for (const key of keys) CATEGORY_LOOKUP.set(key, target);
}

function normaliseRaw(value) {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function mapCategory(raw) {
  const key = normaliseRaw(raw);
  return CATEGORY_LOOKUP.get(key) ?? "General";
}

/**
 * The sheet files 46 real products under "General". These name rules reassign
 * the obvious ones. Only patterns that cannot be mistaken are listed here.
 */
const NAME_RULES = [
  [/\b(baygon|hit|mosquito|cockroach)\b/i, "Household & Cleaning"],
  [/\b(surf|xtraa?|detergent|comfort|vim|giffy|colin|mr muscle|harpic|lizol)\b/i, "Household & Cleaning"],
  [/\b(soap|dhoni|liril|lifebuoy|lux|dettol|santoor|shampoo|face ?wash|perfume|deodorant|razor|shav)\b/i, "Personal Care"],
  [/\b(pepsi|coke|cocacola|coca cola|fanta|sprite|jumbo|juice|milkshake|coffee|cavins|nimbu|bam ?bam)\b/i, "Beverages"],
  [/\bjelly\b|\bfruit cocktail\b/i, "Beverages"],
  [/\b(biscuit|marie|digestive|crunchy|bites)\b/i, "Biscuit"],
  [/\b(pani puri|dalmot|chips|papad|padad|namkeen|bhujia)\b/i, "Snacks"],
  [/\b(dairy milk|silk|oreo|chocolate|choco)\b/i, "Chocolate & Sweets"],
  [/\b(oats|cornflakes|corn flakes|aata|atta|gud|chini|misri|rice|chamal|dal|maida|sooji)\b/i, "Grocery"],
  [/\b(macaroni|pasta|noodle|soup|vermiceli|seviyan)\b/i, "Packaged Food"],
  [/\b(oil|ghee|tel)\b/i, "Oil & Ghee"],
  [/\b(masala|chilli|pepper|haldi|jeera)\b/i, "Spices & Masala"],
  [/\b(ketchup|sauce|jam|vinegar|mayonnaise)\b/i, "Sauces & Condiments"],
];

/**
 * Names whose product type is genuinely unclear from the sheet. Guessing would
 * put them in the wrong shelf, so the owner decides instead.
 */
const AMBIGUOUS_NAME = /\b(newari|tulsi|kleen|dark desire|byron|rajnigandha)\b/i;

function classify(rawCategory, name) {
  const mapped = mapCategory(rawCategory);
  if (mapped !== "General") return mapped;
  for (const [pattern, category] of NAME_RULES) {
    if (pattern.test(name)) return category;
  }
  return "General";
}

const UNIT_MAP = new Map([
  ["piece", "1 pc"],
  ["pieces", "1 pc"],
  ["pc", "1 pc"],
  ["pcs", "1 pc"],
  ["unit", "1 pc"],
  ["packet", "1 packet"],
  ["pack", "1 packet"],
  ["box", "1 box"],
  ["cartoon", "1 carton"],
  ["carton", "1 carton"],
  ["batta", "1 batta"],
  ["bottle", "1 bottle"],
  ["liter", "1 L"],
  ["liters", "1 L"],
  ["litre", "1 L"],
  ["litres", "1 L"],
  ["ltr", "1 L"],
  ["kilogram", "1 kg"],
  ["kg", "1 kg"],
  ["bora 25 kg", "25 kg bag"],
  ["200 grm", "200 g"],
  ["500gm", "500 g"],
  ["500 gm", "500 g"],
  ["100", "100 g"],
]);

function mapUnit(raw) {
  const key = normaliseRaw(raw);
  return UNIT_MAP.get(key) ?? "1 pc";
}

/** Short label used to disambiguate pack sizes of the same product. */
const PACK_LABEL = new Map([
  ["1 packet", "Packet"],
  ["1 box", "Box"],
  ["1 carton", "Carton"],
  ["1 batta", "Batta"],
  ["1 bottle", "Bottle"],
  ["25 kg bag", "25 kg bag"],
]);

// ---------------------------------------------------------------------------
// Name cleaning
// ---------------------------------------------------------------------------

const BRAND_FIXES = [
  [/\bByrron\b/gi, "Byron"],
  [/\bByron\b/gi, "Byron"],
];

const SIZE_TOKEN = /\b(\d+(?:[./]\d+)?)\s*(Ml|ML|Ltr|LTR|Litre|Liter|L|Kg|KG|Gms|Gm|GM|Grm|GRM|G|Pcs|PCS|Pc)\b/g;

function titleCase(value) {
  return value
    .toLowerCase()
    .replace(/(^|[\s/(])([a-z])/g, (_, lead, char) => lead + char.toUpperCase());
}

function cleanName(raw) {
  let name = String(raw ?? "").replace(/\s+/g, " ").trim();

  // "BAMBINO PASTA350G" -> "BAMBINO PASTA 350G". Only when the digits are a
  // size, so brand names like "Mach3" and "7Up" are left alone.
  name = name.replace(/([A-Za-z])(\d+)\s*(GM|GRM|G|KG|ML|LTR|L)\b/gi, "$1 $2 $3");

  // Glue "650ML" into "650 ML" so the size token below can normalise it.
  name = name.replace(/(\d)\s*(GM|GRM|G|KG|ML|LTR|L|PCS|PC)\b/gi, "$1 $2");

  name = titleCase(name);

  for (const [pattern, replacement] of BRAND_FIXES) name = name.replace(pattern, replacement);

  name = name.replace(SIZE_TOKEN, (_, amount, unit) => {
    const lowered = unit.toLowerCase();
    if (lowered === "ml") return `${amount} ml`;
    if (["ltr", "litre", "liter", "l"].includes(lowered)) return `${amount} L`;
    if (["kg"].includes(lowered)) return `${amount} kg`;
    if (["gms", "gm", "grm", "g"].includes(lowered)) return `${amount} g`;
    if (["pcs", "pc"].includes(lowered)) return `${amount} pc`;
    return `${amount} ${unit}`;
  });

  // "1 /2 kg" and "1/ 2 kg" -> "1/2 kg"
  name = name.replace(/(\d)\s*\/\s*(\d)/g, "$1/$2");

  return name.replace(/\s+/g, " ").trim();
}

function nameKey(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, "");
}

// ---------------------------------------------------------------------------
// Sheet reading
// ---------------------------------------------------------------------------

function rowReader(sheet) {
  return toMatrix(sheet.rows).map(({ rowNumber, values }) => ({
    rowNumber,
    at: (index) => (values[index] === null ? null : values[index]),
    text: (index) => (values[index] === null ? "" : String(values[index]).trim()),
    number: (index) => {
      const value = values[index];
      return typeof value === "number" && Number.isFinite(value) ? value : null;
    },
  }));
}

const workbook = readWorkbook(SOURCE);
const sheetByName = new Map(workbook.sheets.map((sheet) => [sheet.name, sheet]));

function requireSheet(name) {
  const sheet = sheetByName.get(name);
  if (!sheet) throw new Error(`Sheet "${name}" is missing from ${path.basename(SOURCE)}`);
  return sheet;
}

const productRows = [];
const review = [];

function flagReview(entry) {
  review.push(entry);
}

function roundPrice(value) {
  return Math.round(value);
}

// --- Pass 1: Sheet14, the clean product master ------------------------------

const master = rowReader(requireSheet("Sheet14"));
let masterKept = 0;

for (const row of master) {
  const rawName = row.text(0);
  if (!rawName) continue;
  if (row.rowNumber === 1 && /productname/i.test(rawName)) continue;

  const code = row.text(1).toLowerCase();
  const rawCategory = row.text(3);
  const rawUnit = row.text(2);
  const rawPrice = row.number(4);
  const rawCost = row.number(5);

  if (SKIP_NAME.test(rawName)) {
    flagReview({
      name: rawName,
      code,
      reason: "Placeholder or test row",
      detail: `Sheet14 row ${row.rowNumber}`,
      action: "Ignored",
    });
    continue;
  }

  if (TOBACCO_RAW.has(normaliseRaw(rawCategory)) || /\b(cigarette|gutka|khaini|surti)\b/.test(normaliseRaw(rawName))) {
    flagReview({
      name: rawName,
      code,
      reason: "Tobacco product",
      detail: `Category "${rawCategory}", price Rs ${rawPrice ?? "-"}`,
      action: "Excluded from online catalog",
    });
    continue;
  }

  const price = rawPrice === null ? null : roundPrice(rawPrice);

  if (price === null || price <= 0) {
    flagReview({
      name: cleanName(rawName),
      code,
      reason: "No selling price",
      detail: `Cost Rs ${rawCost ?? "-"} with no selling price in the sheet`,
      action: "Set a selling price, then add",
    });
    continue;
  }

  if (rawCost !== null && rawCost < 0) {
    flagReview({
      name: cleanName(rawName),
      code,
      reason: "Negative cost",
      detail: `Price Rs ${price}, cost Rs ${rawCost}`,
      action: "Confirm the real cost and price",
    });
  } else if (rawCost !== null && rawCost > 0 && rawCost >= price) {
    flagReview({
      name: cleanName(rawName),
      code,
      reason: "Selling price below cost",
      detail: `Price Rs ${price}, cost Rs ${rawCost} (loss of Rs ${(rawCost - price).toFixed(2)})`,
      action: "Raise the price before selling online",
    });
  }

  if (price < 3) {
    flagReview({
      name: cleanName(rawName),
      code,
      reason: "Low price after rounding",
      detail: `Price Rs ${price} (from ${rawPrice})`,
      action: "Confirm this is the intended retail price",
    });
  }

  productRows.push({
    name: cleanName(rawName),
    rawName,
    code,
    unit: mapUnit(rawUnit),
    category: classify(rawCategory, cleanName(rawName)),
    price,
    cost: rawCost,
    stock: null,
    barcode: null,
    source: "Sheet14",
  });
  masterKept++;
}

// --- Pass 2: backfill codes that only exist on the clean companion sheets ---

const knownCodes = new Set(productRows.map((row) => row.code).filter(Boolean));
let backfilled = 0;

for (const sheetName of ["Sheet12", "product Lists"]) {
  const rows = rowReader(requireSheet(sheetName));

  for (const row of rows) {
    const rawName = row.text(0);
    if (!rawName) continue;

    // Sheet12 has a shifted variant where column F holds a cost instead of VAT.
    const code = row.text(1).toLowerCase();
    if (!code || code === "productcode") continue;
    if (knownCodes.has(code)) continue;

    if (TOBACCO_RAW.has(normaliseRaw(row.text(sheetName === "Sheet12" ? 2 : 2)))) {
      continue;
    }

    // Sheet12: D=category, E=unit, H=price, I=stock, J=barcode
    // product Lists: C=category, D=unit, H=price, I=stock, J=barcode
    const priceValue = row.number(7);
    if (priceValue === null || priceValue <= 0) continue;

    const price = roundPrice(priceValue);
    const rawCategory = row.text(2);
    const category = classify(rawCategory, cleanName(rawName));

    if (TOBACCO_RAW.has(normaliseRaw(rawCategory))) continue;

    productRows.push({
      name: cleanName(rawName),
      rawName,
      code,
      unit: mapUnit(row.text(3)),
      category,
      price,
      cost: row.number(6),
      stock: row.number(8),
      barcode: sanitiseBarcode(row.text(9)),
      source: sheetName,
    });
    knownCodes.add(code);
    backfilled++;
  }
}

function sanitiseBarcode(value) {
  const digits = String(value ?? "").trim();
  return /^\d{8,14}$/.test(digits) ? digits : null;
}

// --- Pass 3: collapse duplicates that survived under different codes --------

const byIdentity = new Map();
let collapsed = 0;

for (const row of productRows) {
  const identity = `${nameKey(row.name)}|${row.unit}|${row.price}`;
  const existing = byIdentity.get(identity);
  if (existing) {
    collapsed++;
    if (!existing.barcode && row.barcode) existing.barcode = row.barcode;
    if (existing.stock === null && row.stock !== null) existing.stock = row.stock;
    continue;
  }
  byIdentity.set(identity, row);
}

let unique = [...byIdentity.values()];

// --- Pass 4: disambiguate pack sizes of the same product --------------------

const byName = new Map();
for (const row of unique) {
  const key = nameKey(row.name);
  if (!byName.has(key)) byName.set(key, []);
  byName.get(key).push(row);
}

for (const group of byName.values()) {
  if (group.length < 2) continue;
  const units = new Set(group.map((row) => row.unit));
  if (units.size < 2) continue;

  for (const row of group) {
    const label = PACK_LABEL.get(row.unit);
    if (!label) continue;
    row.name = `${row.name} (${label})`;
  }
}

// --- Pass 5: barcode + stock enrichment from the companion sheets ------------
const barcodeByCode = new Map();
const stockByCode = new Map();

for (const sheetName of ["Sheet12", "product Lists"]) {
  for (const row of rowReader(requireSheet(sheetName))) {
    const code = row.text(1).toLowerCase();
    if (!code) continue;

    const barcode = sanitiseBarcode(row.text(9));
    if (barcode && !barcodeByCode.has(code)) barcodeByCode.set(code, barcode);

    const stock = row.number(8);
    if (stock !== null && !stockByCode.has(code)) stockByCode.set(code, stock);
  }
}

let barcodes = 0;
let withStock = 0;
let outOfStock = 0;

for (const row of unique) {
  if (!row.barcode && barcodeByCode.has(row.code)) row.barcode = barcodeByCode.get(row.code);
  if (row.barcode) barcodes++;

  if (row.stock === null && stockByCode.has(row.code)) row.stock = stockByCode.get(row.code);
  if (row.stock !== null) {
    withStock++;
    if (row.stock <= 0) outOfStock++;
  }
}

// --- Pass 6: pack-size price sanity -----------------------------------------

/**
 * A bigger pack of the same product should never be cheaper than a smaller one.
 * When it is, the sheet almost always has a wrong price, so both go to review
 * rather than onto the shop.
 */
const SIZE_PATTERN = /\b(\d+(?:[./]\d+)?)\s*(g|kg|ml|l)\b/i;

/** Normalises "1 /2 L" and "1/2 kg" into a readable form. */
function normaliseFractions(value) {
  return value.replace(/\b(\d+)\s*\/\s*(\d+)\b/g, "$1/$2");
}

function baseName(name) {
  return normaliseFractions(name)
    .replace(/\b\d+(?:[./]\d+)?\s*(g|kg|ml|l|pc|packet|box|carton)\b/gi, " ")
    .replace(/[^a-z ]/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** Size in grams or millilitres, or null when the name carries no size. */
function sizeOf(name) {
  const normalised = normaliseFractions(name);

  const fraction = normalised.match(/\b(\d+)\s*\/\s*(\d+)\s*(g|kg|ml|l)\b/i);
  if (fraction) {
    const amount = Number(fraction[1]) / Number(fraction[2]);
    const unit = fraction[3].toLowerCase();
    if (Number.isFinite(amount)) return unit === "kg" || unit === "l" ? amount * 1000 : amount;
  }

  const match = normalised.match(SIZE_PATTERN);
  if (!match) return null;
  const amount = Number(match[1]);
  if (!Number.isFinite(amount)) return null;
  const unit = match[2].toLowerCase();
  if (unit === "kg" || unit === "l") return amount * 1000;
  return amount;
}

const byBase = new Map();
for (const row of unique) {
  const base = baseName(row.name);
  if (!base) continue;
  if (!byBase.has(base)) byBase.set(base, []);
  byBase.get(base).push(row);
}

const suspicious = new Set();

for (const group of byBase.values()) {
  if (group.length < 2) continue;

  const sized = group
    .map((row) => ({ row, size: sizeOf(row.name) }))
    .filter((entry) => entry.size !== null)
    .sort((a, b) => a.size - b.size);

  if (sized.length < 2) continue;

  const smallest = sized[0];
  const largest = sized[sized.length - 1];
  if (largest.size <= smallest.size) continue;
  if (largest.row.price >= smallest.row.price) continue;

  for (const entry of [smallest, largest]) {
    if (suspicious.has(entry.row)) continue;
    suspicious.add(entry.row);
    const partner = entry === smallest ? largest : smallest;
    flagReview({
      name: entry.row.name,
      code: entry.row.code,
      reason: "Price looks wrong for pack size",
      detail: `Rs ${entry.row.price} vs ${partner.row.name} at Rs ${partner.row.price} — the larger pack is cheaper`,
      action: "Check both prices, then add",
    });
  }
}

if (suspicious.size > 0) {
  unique = unique.filter((row) => !suspicious.has(row));
}

// --- Pass 7: same name + unit but two different prices ----------------------

/**
 * The shop's own identity for a product is name + unit, so two rows that share
 * both but disagree on price are a data conflict — most often two pack sizes
 * that were never labelled. Importing either one would be a guess.
 */
const identityGroups = new Map();
for (const row of unique) {
  const key = `${nameKey(row.name)}|${row.unit}`;
  if (!identityGroups.has(key)) identityGroups.set(key, []);
  identityGroups.get(key).push(row);
}

const conflicts = new Set();

for (const group of identityGroups.values()) {
  if (group.length < 2) continue;
  const prices = new Set(group.map((row) => row.price));
  if (prices.size < 2) continue;

  for (const row of group) {
    conflicts.add(row);
    const others = group
      .filter((other) => other !== row)
      .map((other) => `Rs ${other.price} (${other.code || "no code"})`)
      .join(", ");
    flagReview({
      name: row.name,
      code: row.code,
      reason: "Same name and unit, different price",
      detail: `Rs ${row.price} here, ${others} on another row`,
      action: "Label them by size or delete the wrong row",
    });
  }
}

if (conflicts.size > 0) {
  unique = unique.filter((row) => !conflicts.has(row));
}

// --- Pass 8: names we cannot classify with confidence -----------------------

const ambiguous = unique.filter(
  (row) => row.category === "General" && AMBIGUOUS_NAME.test(row.name)
);

for (const row of ambiguous) {
  flagReview({
    name: row.name,
    code: row.code,
    reason: "Unclear product type",
    detail: `Sheet lists it under "General" — unclear which shelf it belongs to`,
    action: "Assign a category, then add",
  });
}

if (ambiguous.length > 0) {
  const drop = new Set(ambiguous);
  unique = unique.filter((row) => !drop.has(row));
}

// --- Pass 9: leftover names from the opening sheet with no price anywhere ---

const pricedNames = new Set();
for (const row of [...unique, ...review]) pricedNames.add(nameKey(row.name));
for (const row of unique) pricedNames.add(nameKey(row.rawName));

const opening = rowReader(requireSheet("opening sheet"));
for (const row of opening) {
  const rawName = row.text(0);
  if (!rawName || row.rowNumber === 1) continue;
  if (/^product code$/i.test(rawName)) continue;
  if (pricedNames.has(nameKey(rawName))) continue;

  const quantity = row.number(2);
  flagReview({
    name: cleanName(rawName),
    code: row.text(1),
    reason: "In opening stock but no price",
    detail: `Quantity ${quantity ?? "-"} in the opening count, never priced in any sheet`,
    action: "Add a price, then import",
  });
  pricedNames.add(nameKey(rawName));
}

// --- Sort and write ---------------------------------------------------------

const CATEGORY_ORDER = [
  "Grocery",
  "Oil & Ghee",
  "Spices & Masala",
  "Packaged Food",
  "Biscuit",
  "Snacks",
  "Chocolate & Sweets",
  "Beverages",
  "Sauces & Condiments",
  "Personal Care",
  "Hair Care",
  "Household & Cleaning",
  "General",
];

unique.sort((a, b) => {
  const catA = CATEGORY_ORDER.indexOf(a.category);
  const catB = CATEGORY_ORDER.indexOf(b.category);
  if (catA !== catB) return catA - catB;
  return a.name.localeCompare(b.name, "en");
});

function csvCell(value) {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function writeCsv(file, header, rows) {
  const body = rows.map((row) => row.map(csvCell).join(","));
  // UTF-8 BOM so Excel on Windows opens the file with the right encoding.
  const content = `\uFEFF${header.join(",")}\n${body.join("\n")}\n`;
  fs.writeFileSync(file, content, "utf8");
}

fs.mkdirSync(OUT_DIR, { recursive: true });

const productsFile = path.join(OUT_DIR, "kalki-products.csv");
writeCsv(
  productsFile,
  ["name_en", "unit", "price", "category", "in_stock", "stock_qty", "barcode", "source_code"],
  unique.map((row) => [
    row.name,
    row.unit,
    row.price,
    row.category,
    row.stock === null ? "true" : row.stock > 0 ? "true" : "false",
    row.stock === null ? "" : row.stock,
    row.barcode ?? "",
    row.code,
  ])
);

const reviewFile = path.join(OUT_DIR, "needs-review.csv");
writeCsv(
  reviewFile,
  ["name", "code", "reason", "detail", "action"],
  review.map((row) => [row.name, row.code, row.reason, row.detail, row.action])
);

// --- Report -----------------------------------------------------------------

const categoryCounts = new Map();
for (const row of unique) {
  categoryCounts.set(row.category, (categoryCounts.get(row.category) || 0) + 1);
}

const reviewCounts = new Map();
for (const row of review) {
  reviewCounts.set(row.reason, (reviewCounts.get(row.reason) || 0) + 1);
}

console.log(`Source: ${path.basename(SOURCE)}`);
console.log(`  Sheet14 product rows kept : ${masterKept}`);
console.log(`  Backfilled from other sheets: ${backfilled}`);
console.log(`  Duplicate rows collapsed   : ${collapsed}`);
console.log(`  Final products             : ${unique.length}`);
console.log(`  With barcode               : ${barcodes} (${Math.round((100 * barcodes) / unique.length)}%)`);
console.log(`  With stock figure          : ${withStock}, of which out of stock: ${outOfStock}`);
console.log("");
console.log("Products per category:");
for (const [category, count] of [...categoryCounts].sort((a, b) => b[1] - a[1])) {
  console.log(`  ${category.padEnd(22)} ${count}`);
}
console.log("");
console.log("Held back for review:");
for (const [reason, count] of [...reviewCounts].sort((a, b) => b[1] - a[1])) {
  console.log(`  ${reason.padEnd(32)} ${count}`);
}
console.log("");
console.log(`Wrote ${path.relative(ROOT, productsFile)}`);
console.log(`Wrote ${path.relative(ROOT, reviewFile)}`);
