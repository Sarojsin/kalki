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
const {
  OPENING_DUPLICATES,
  ADD_CONFIDENT,
  ADD_ESTIMATE,
  SKIP_ROWS,
} = require("./lib/product-decisions");

const ROOT = path.resolve(__dirname, "..");
const SOURCE = process.argv[2] || path.join(ROOT, "Kalki Departmental Stores .xlsx");
const OUT_DIR = path.join(ROOT, "data");

const round2 = (value) => Math.round(value * 100) / 100;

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
  [/\b(newari)\b/i, "Grocery"],
  [/\b(dark desire)\b/i, "Personal Care"],
  [/\b(kleen)\b/i, "Personal Care"],
  [/\b(byron)\b/i, "Personal Care"],
  [/\b(masala|chilli|pepper|haldi|jeera)\b/i, "Spices & Masala"],
  [/\b(ketchup|sauce|jam|vinegar|mayonnaise)\b/i, "Sauces & Condiments"],
];

/**
 * Names whose product type cannot be settled from the sheet. Guessing would put
 * them on the wrong shelf, so the owner decides.
 */
const AMBIGUOUS_NAME = /\b(rajnigandha|tulsi)\b/i;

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
  // Keep a trailing "+" distinct: "Ariel Complete" and "Ariel Complete+" are
  // two different products on the shelf.
  return String(value)
    .toLowerCase()
    .replace(/\s*\+\s*/g, "+")
    .replace(/[^a-z0-9+]+/g, "");
}

/**
 * Looser key for matching an opening-sheet row against a decision entry.
 * Drops pack sizes and unit words so "MISRI 500GM", "Misri 500 g" and "Misri"
 * all collapse to the same product.
 */
function matchKey(value) {
  return String(value)
    .toLowerCase()
    .replace(/\b\d+(?:[./]\d+)?\s*(g|gm|gms|grm|kg|ml|l|ltr|litre|liter|pc|pcs|piece|packet|pack|box|carton|bottle|mm)\b/g, " ")
    .replace(/[^a-z0-9]+/g, "");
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
const priceAdjustments = [];

function flagReview(entry) {
  review.push(entry);
}

function roundPrice(value) {
  return Math.round(value);
}

/**
 * Smallest retail price that still makes money on a row whose sheet price is at
 * or below cost. Rounds up to the next Rs 5, which matches how the shop prices
 * everything else, so the shelf ticket stays a clean number.
 */
function costFloorPrice(cost) {
  return Math.ceil((cost + 1) / 5) * 5;
}

// --- Pass 1: Sheet14, the clean product master ------------------------------

const master = rowReader(requireSheet("Sheet14"));
let masterKept = 0;

/**
 * Codes that already carry a real selling price somewhere on Sheet14. Sheet14
 * repeats a product once per pack format ("Piece", "packet", "cartoon") and
 * leaves the alternate formats unpriced; those must not be reported as missing
 * a price when the product itself is priced.
 */
const pricedCodes = new Map();
for (const row of master) {
  const code = row.text(1).toLowerCase();
  const price = row.number(4);
  if (!code || price === null || price <= 0) continue;
  if (!pricedCodes.has(code)) pricedCodes.set(code, row.number(5));
}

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

  // No selling price on the sheet. If a real cost exists, derive a shelf price
  // from it (owner's instruction: use the cost figure for now) instead of
  // holding the product back. A zero/blank cost gives nothing to work from.
  if (price === null || price <= 0) {
    if (rawCost !== null && rawCost > 0) {
      const derived = costFloorPrice(rawCost);
      priceAdjustments.push({
        name: cleanName(rawName),
        code,
        from: null,
        to: derived,
        cost: rawCost,
        rule: "Derived from cost",
        note: `No selling price on the sheet; priced from cost Rs ${round2(rawCost)}`,
      });

      productRows.push({
        name: cleanName(rawName),
        rawName,
        code,
        unit: mapUnit(rawUnit),
        category: classify(rawCategory, cleanName(rawName)),
        price: derived,
        cost: rawCost,
        stock: null,
        barcode: null,
        source: "Sheet14",
      });
      masterKept++;
      continue;
    }

    // An unpriced alternate pack format of a product that is priced elsewhere
    // on the sheet is not a real gap — it is the same SKU under another label.
    if (pricedCodes.has(code)) continue;

    flagReview({
      name: cleanName(rawName),
      code,
      reason: "No selling price",
      detail: `Cost Rs ${rawCost ?? "-"} with no selling price in the sheet`,
      action: "Set a selling price, then add",
    });
    continue;
  }

  // A product may never be sold at or below its own cost. Where the sheet has
  // a loss price, the cost is lifted to the next clean retail price above cost
  // and the change is recorded so the owner can review it.
  let finalPrice = price;

  if (rawCost !== null && rawCost < 0) {
    // A negative cost is a data error, not a real cost. The shelf price on the
    // row is still valid, so the product is kept and the bad cost is dropped
    // and noted rather than pulling the product off the shop.
    priceAdjustments.push({
      name: cleanName(rawName),
      code,
      from: price,
      to: price,
      cost: null,
      rule: "Dropped bad cost",
      note: `Sheet cost Rs ${rawCost} is a data error; kept price Rs ${price} and ignored the cost`,
    });
  } else if (rawCost !== null && rawCost > 0 && rawCost >= price) {
    const floor = costFloorPrice(rawCost);
    finalPrice = floor;

    priceAdjustments.push({
      name: cleanName(rawName),
      code,
      from: price,
      to: floor,
      cost: rawCost,
      rule: "Cost floor",
      note: `Sheet price Rs ${price} was below cost Rs ${round2(rawCost)}; raised to Rs ${floor}`,
    });
  }

  // Very low shelf prices (Hajmola at Rs 1.25) are legitimate for a single
  // piece, so they are rounded up to the nearest rupee and kept.
  if (finalPrice < 1) finalPrice = 1;

  productRows.push({
    name: cleanName(rawName),
    rawName,
    code,
    unit: mapUnit(rawUnit),
    category: classify(rawCategory, cleanName(rawName)),
    price: finalPrice,
    cost: rawCost !== null && rawCost < 0 ? null : rawCost,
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

// --- Pass 6: pack-size helpers ----------------------------------------------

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

  // Multi-packs ("4*100 g", "5 x 100 g") are a different product line from the
  // single bar, so they never take part in a size comparison.
  if (/\d\s*[*x×]\s*\d/i.test(normalised)) return null;

  // Two-part packs like "100+8.55 g" add up to one packet.
  const plus = normalised.match(/\b(\d+(?:\.\d+)?)\s*\+\s*(\d+(?:\.\d+)?)\s*(g|kg|ml|l)\b/i);
  if (plus) {
    let amount = Number(plus[1]) + Number(plus[2]);
    const unit = plus[3].toLowerCase();
    if (Number.isFinite(amount)) {
      if (unit === "kg" || unit === "l") amount *= 1000;
      return amount;
    }
  }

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

/**
 * Median price-per-gram across every sized row that shares a base product name.
 * Used to decide which of several same-name rows looks like the real shelf item.
 */
function familyRate(rows, base) {
  const rates = rows
    .filter((row) => baseName(row.name) === base)
    .map((row) => {
      const size = sizeOf(row.name);
      return size && size > 0 && row.price > 0 ? row.price / size : null;
    })
    .filter((value) => value !== null)
    .sort((a, b) => a - b);

  if (rates.length === 0) return null;
  return rates[Math.floor(rates.length / 2)];
}

// --- Pass 7: same name + unit but two different prices ----------------------

/**
 * The shop's own identity for a product is name + unit. Two rows that share
 * both but disagree on price are almost always the same shelf item entered
 * twice. Dropping both hides the product from customers, so one row is kept and
 * the rest are reported for the owner to delete.
 *
 * Which row to keep: the one whose price-per-gram matches the rest of that
 * product's size family. A mislabelled pack size usually shows up as an
 * implausibly cheap row (Rs 40 for 500 g when the 100 g is Rs 35), and picking
 * "cheapest wins" would keep exactly that mistake. This runs before the
 * pack-size comparison so junk duplicates cannot poison that check.
 */
const identityGroups = new Map();
for (const row of unique) {
  const key = `${nameKey(row.name)}|${row.unit}`;
  if (!identityGroups.has(key)) identityGroups.set(key, []);
  identityGroups.get(key).push(row);
}

const conflictDrops = new Set();

for (const group of identityGroups.values()) {
  if (group.length < 2) continue;
  const prices = new Set(group.map((row) => row.price));
  if (prices.size < 2) continue;

  const base = baseName(group[0].name);
  const rate = familyRate(unique, base);

  const ranked = [...group].sort((a, b) => {
    // A row priced below its own cost is never the right one to keep.
    const aSafe = a.cost === null || a.cost <= 0 || a.price > a.cost ? 0 : 1;
    const bSafe = b.cost === null || b.cost <= 0 || b.price > b.cost ? 0 : 1;
    if (aSafe !== bSafe) return aSafe - bSafe;

    // Otherwise keep the row closest to the family's usual price-per-gram.
    if (rate !== null) {
      const aSize = sizeOf(a.name);
      const bSize = sizeOf(b.name);
      const aDelta = aSize ? Math.abs(a.price / aSize - rate) : Infinity;
      const bDelta = bSize ? Math.abs(b.price / bSize - rate) : Infinity;
      if (aDelta !== bDelta) return aDelta - bDelta;
    }

    const aSafe2 = a.cost === null || a.cost <= 0 ? 1 : 0;
    const bSafe2 = b.cost === null || b.cost <= 0 ? 1 : 0;
    if (aSafe2 !== bSafe2) return aSafe2 - bSafe2;
    return a.price - b.price;
  });

  const keeper = ranked[0];

  for (const row of group) {
    if (row === keeper) continue;
    conflictDrops.add(row);
    flagReview({
      name: row.name,
      code: row.code,
      reason: "Duplicate row, different price",
      detail: `Same name and unit as ${keeper.name} (${keeper.code || "no code"}) at Rs ${keeper.price}. This row said Rs ${row.price} and was not imported.`,
      action: "Delete this row in the sheet if the kept price is right",
    });
  }
}

if (conflictDrops.size > 0) {
  unique = unique.filter((row) => !conflictDrops.has(row));
}

// --- Pass 6b: pack-size price sanity ----------------------------------------

/**
 * A bigger pack of the same product should never be cheaper than a smaller one.
 * When it is, the sheet almost always has a wrong price, so the odd row goes to
 * review rather than onto the shop. Bulk sizes that merely cost less per gram
 * are normal retail and are deliberately not flagged.
 */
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
    .filter((entry) => entry.size !== null && entry.size > 0)
    .sort((a, b) => a.size - b.size);

  if (sized.length < 2) continue;

  for (let i = 1; i < sized.length; i++) {
    const small = sized[i - 1];
    const large = sized[i];

    if (large.size <= small.size) continue;
    // Strictly cheaper larger pack — an equal price is normal after rounding.
    if (large.row.price >= small.row.price) continue;

    suspicious.add(large.row);
    flagReview({
      name: large.row.name,
      code: large.row.code,
      reason: "Price looks wrong for pack size",
      detail: `Rs ${large.row.price} for the larger ${large.size >= 1000 ? large.size / 1000 + " kg/L" : large.size + " g/ml"} pack, but ${small.row.name} (${small.size >= 1000 ? small.size / 1000 + " kg/L" : small.size + " g/ml"}) costs Rs ${small.row.price} — the bigger pack should not be cheaper`,
      action: "Confirm the real pack size or price, then add",
    });
  }
}

if (suspicious.size > 0) {
  unique = unique.filter((row) => !suspicious.has(row));
}

// --- Pass 8: names we cannot classify with confidence -----------------------

const skipNamesForPass8 = new Map(SKIP_ROWS.map((entry) => [nameKey(entry.name), entry]));

const ambiguous = unique.filter((row) => {
  if (row.category !== "General") return false;
  if (skipNamesForPass8.has(nameKey(row.name))) return true;
  return AMBIGUOUS_NAME.test(row.name);
});

for (const row of ambiguous) {
  const skip = skipNamesForPass8.get(nameKey(row.name));
  if (skip) {
    flagReview({
      name: row.name,
      code: row.code,
      reason: "Not sold online",
      detail: skip.note,
      action: "Kept off the shop on purpose",
    });
    continue;
  }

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

// --- Pass 9: resolve the opening sheet against the manual decisions ---------

const pricedNames = new Set();
for (const row of [...unique, ...review]) pricedNames.add(nameKey(row.name));
for (const row of unique) pricedNames.add(nameKey(row.rawName));

// Loose indexes for names the sheet spells differently ("MISRI 500GM" vs
// "Misri 500 g", "Meenbhog" vs "MEENBHOG 25KG"). These fall back over the
// literal name and the optional `opening` alias a decision can carry.
function decisionAliases(entry) {
  return [entry.opening, entry.name].filter((value) => typeof value === "string" && value.length > 0);
}

function buildAliasIndex(entries) {
  const exact = new Map();
  const loose = new Map();
  for (const entry of entries) {
    for (const alias of decisionAliases(entry)) {
      exact.set(nameKey(alias), entry);
      loose.set(matchKey(alias), entry);
    }
  }
  return { exact, loose };
}

const duplicateIndex = buildAliasIndex(OPENING_DUPLICATES);
const skipIndex = buildAliasIndex(SKIP_ROWS.map((entry) => ({ name: entry.name, ...entry })));
const additionIndex = buildAliasIndex([...ADD_CONFIDENT, ...ADD_ESTIMATE]);

const opening = rowReader(requireSheet("opening sheet"));
const addedRows = [];
let addedFromOpening = 0;

for (const row of opening) {
  const rawName = row.text(0);
  if (!rawName || row.rowNumber === 1) continue;
  if (/^product code$/i.test(rawName)) continue;

  const key = nameKey(rawName);
  if (pricedNames.has(key)) continue;

  const looseKey = matchKey(rawName);
  const quantity = row.number(2);
  const quantityLabel = quantity === null ? "-" : String(quantity);

  // 1. Already on the shop under another name.
  const duplicate = duplicateIndex.exact.get(key) ?? duplicateIndex.loose.get(looseKey);
  if (duplicate) {
    flagReview({
      name: cleanName(rawName),
      code: row.text(1),
      reason: "Already in catalog",
      detail: `Same item as "${duplicate.catalog}" (${quantityLabel} in opening stock)`,
      action: "No action — it is already on the shop",
    });
    pricedNames.add(key);
    continue;
  }

  // 2. Deliberately kept off the shop.
  const skip = skipIndex.exact.get(key) ?? skipIndex.loose.get(looseKey);
  if (skip) {
    flagReview({
      name: cleanName(rawName),
      code: row.text(1),
      reason: "Not sold online",
      detail: `${skip.note} (${quantityLabel} in opening stock)`,
      action: "Kept off the shop on purpose",
    });
    pricedNames.add(key);
    continue;
  }

  // 3. A real product we have priced by hand.
  const addition = additionIndex.exact.get(key) ?? additionIndex.loose.get(looseKey);
  if (addition) {
    const isEstimate = !("source" in addition);
    const unit = addition.unit ?? "1 pc";

    if (isEstimate) {
      priceAdjustments.push({
        name: addition.name,
        code: row.text(1),
        from: null,
        to: addition.price,
        cost: null,
        rule: "Estimated price",
        note: `${addition.category}: no price in the workbook. Defaulted to Rs ${addition.price}; confirm the packet price.`,
      });
    }

    addedRows.push({
      name: cleanName(addition.name),
      rawName,
      code: row.text(1).toLowerCase(),
      unit,
      category: addition.category,
      price: addition.price,
      cost: null,
      stock: quantity,
      barcode: null,
      source: "opening sheet",
    });
    pricedNames.add(key);
    addedFromOpening++;
    continue;
  }

  // 4. Nothing on file: keep it visible for the owner.
  flagReview({
    name: cleanName(rawName),
    code: row.text(1),
    reason: "In opening stock but no price",
    detail: `Quantity ${quantityLabel} in the opening count, never priced in any sheet`,
    action: "Add a price, then import",
  });
  pricedNames.add(key);
}

// Merge the hand-priced opening-sheet products into the catalog.
if (addedRows.length > 0) {
  const existingKeys = new Set(unique.map((row) => `${nameKey(row.name)}|${row.unit}`));
  for (const row of addedRows) {
    const key = `${nameKey(row.name)}|${row.unit}`;
    if (existingKeys.has(key)) continue;
    existingKeys.add(key);
    unique.push(row);
  }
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
  "Puja Samagri",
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

// Every price that was not simply taken from the sheet, so the owner can audit
// and correct them without hunting through the workbook.
const adjustmentsFile = path.join(OUT_DIR, "price-adjustments.csv");
writeCsv(
  adjustmentsFile,
  ["name", "code", "rule", "was", "now", "cost", "note"],
  priceAdjustments.map((row) => [
    row.name,
    row.code,
    row.rule,
    row.from === null ? "" : row.from,
    row.to === null ? "" : row.to,
    row.cost === null ? "" : round2(row.cost),
    row.note,
  ])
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
console.log(`Price changes recorded: ${priceAdjustments.length}`);
const costFloors = priceAdjustments.filter((row) => row.rule === "Cost floor");
if (costFloors.length > 0) {
  console.log(`  Raised above cost (${costFloors.length}):`);
  for (const row of costFloors) {
    console.log(`    ${row.name.padEnd(26)} Rs ${row.from} -> Rs ${row.to} (cost ${round2(row.cost)})`);
  }
}
console.log("");
console.log(`Wrote ${path.relative(ROOT, productsFile)}`);
console.log(`Wrote ${path.relative(ROOT, reviewFile)}`);
console.log(`Wrote ${path.relative(ROOT, adjustmentsFile)}`);
