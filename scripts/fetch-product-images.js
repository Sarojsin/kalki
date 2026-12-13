"use strict";

/**
 * Download one product photo per catalog item and record the result.
 *
 * The storefront renders `imageUrl` straight into an <img src>, and that field is
 * validated as a URL, so images are saved under `public/` and logged as the web
 * path (`/images/products/<name>.jpg`) rather than a filesystem path. That makes
 * every downloaded image usable by the shop the moment it lands.
 *
 * Sources, in order:
 *
 *   1. Open Food Facts - openly licensed, so tried first, but it is a food
 *      database and holds almost nothing for incense, camphor or ritual items.
 *      It is only consulted when the product name contains a word OFF reliably
 *      understands, because a bare brand name collides with unrelated food
 *      ("Abir" is puja powder on the shelf but peeled sesame in that database).
 *   2. Bing Images - the practical source. Google Images and DuckDuckGo both
 *      serve JavaScript shells or throttle anonymous callers into returning
 *      empty results; Bing's async image endpoint returns real URLs and titles.
 *
 * Results are appended to `data/product_images_log.csv` one row at a time, so an
 * interrupted run keeps everything it already fetched and resumes where it left
 * off when run again.
 *
 * Usage:
 *   node scripts/fetch-product-images.js                    # Puja Samagri
 *   node scripts/fetch-product-images.js --category=Grocery
 *   node scripts/fetch-product-images.js --pending           # every product with no image
 *   node scripts/fetch-product-images.js --limit=5          # try a few first
 *   node scripts/fetch-product-images.js --force            # redo logged names
 *
 * `--pending` reads the products collection instead of the catalog, so it picks
 * up exactly the products the shop cannot render a photo for - whatever their
 * category - and uses each product's own category to build the search query.
 * Every row it writes is picked up later by scripts/publish-product-images.js.
 */

require("dotenv").config({ path: ".env.local", quiet: true });

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { readCsvFile } = require("./lib/csv");
const { safeStem } = require("./lib/imagePipeline");

const ROOT = path.resolve(__dirname, "..");
const CATALOG = path.join(ROOT, "data", "kalki-products.csv");
const IMAGE_DIR = path.join(ROOT, "public", "images", "products");
const WEB_PREFIX = "/images/products";
const LOG_FILE = path.join(ROOT, "data", "product_images_log.csv");

const argv = process.argv.slice(2);
const argValue = (name, fallback) => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.split("=").slice(1).join("=") : fallback;
};
const hasFlag = (name) => argv.includes(`--${name}`);

const CATEGORY = argValue("category", "Puja Samagri");
const LIMIT = Number(argValue("limit", "0")) || 0;
const FORCE = hasFlag("force");
const PENDING = hasFlag("pending");

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

const MIN_BYTES = 10 * 1024;
// A 180 px image looks like a blurred thumbnail once a product page stretches
// it; 500 px is the smallest edge that still reads as a product photo.
const MIN_EDGE = 500;
const MAX_CANDIDATES = 8;
const DELAY_MS = Number(argValue("delay", "2000")) || 2000;
// Bing answers 200 with an empty payload when it decides we are too eager. One
// retry is not enough for a 200-product run, so the wait escalates.
const EMPTY_RETRY_DELAYS_MS = [12000, 25000, 50000];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------------------------------------------------------------------------
// Search terms
// ---------------------------------------------------------------------------

/**
 * A bare product name is a dangerous search: "Arpan" returns a Turkish
 * self-propelled howitzer and "Shree" returns a clothing brand. Every name is
 * given a category phrase so the results are the thing actually on the shelf.
 * The rules are ordered; the first match wins.
 */
const QUERY_RULES = [
  [/\b(kapur|camphor)\b/i, "camphor packet puja"],
  [/\b(gopi chandan|chandanam|deepmala|rajdhani kesar)\b/i, "chandan powder puja pack"],
  [/\b(tilak|kasturi)\b/i, "tilak puja pack"],
  [/\b(sindur|sindoor|abir|kesari)\b/i, "puja powder packet"],
  [/\b(puja ghee)\b/i, "ghee packet"],
  [/\b(kalash|kalas)\b/i, "brass puja pot"],
  [/\b(bansuri|flute)\b/i, "puja flute"],
  [/\b(damaru)\b/i, "puja drum"],
  [/\b(dhupauro|dhup)\b/i, "dhoop holder puja"],
  [/\b(batta)\b/i, "puja batta"],
  [/\b(ruru|pitambari)\b/i, "pitambari puja powder"],
  [/\b(cone)\b/i, "dhoop cone incense box"],
  [/\b(nag champa|nag patchouli|nag meditation)\b/i, "incense sticks box"],
  [/\b(mangaldeep|morning glory|jasmine|hari darshan|surya darshan)\b/i, "agarbatti packet"],
];

/** Generic fallback for any remaining incense-style name. */
const DEFAULT_SUFFIX = "agarbatti incense packet";

/**
 * For every category except Puja Samagri the query is simply the product name
 * plus a shelf phrase, because the name already says what the item is
 * ("Tata Salt 1 kg", "Wai Wai Chicken Noodles") - only the puja names above are
 * ambiguous enough to need a per-word rule.
 */
const CATEGORY_SUFFIX = {
  Grocery: "grocery packet",
  "Personal Care": "personal care product",
  Snacks: "snack packet",
  Beverages: "beverage bottle",
  "Household & Cleaning": "cleaning product",
  Biscuit: "biscuit packet",
  "Puja Samagri": DEFAULT_SUFFIX,
  "Spices & Masala": "spice packet",
  "Chocolate & Sweets": "chocolate sweets",
  "Packaged Food": "packaged food",
  "Hair Care": "hair care product",
  "Oil & Ghee": "oil bottle",
  "Sauces & Condiments": "sauce bottle",
};

/**
 * Words that carry no meaning for matching a search title: units, pack words
 * and glue words. They are dropped before comparing a title to a name.
 */
const NAME_STOPWORDS = new Set([
  "kg", "g", "gm", "gms", "gram", "grams", "ml", "l", "lt", "ltr", "litre",
  "liter", "pcs", "pc", "piece", "pieces", "pack", "packet", "pkt", "box",
  "bottle", "tin", "pouch", "sachet", "jar", "of", "and", "with", "the", "for",
  "per", "each", "net", "weight", "size", "small", "medium", "large",
]);

/**
 * Words that identify an acceptable search result. A result is only used when
 * its title mentions one of these, which is what separates a real "Abir Powder
 * puja pack" listing from an unrelated product that merely shares a name.
 */
const RELEVANT_WORDS = [
  "abir", "abeer", "agarbatti", "agarbathi", "incense", "camphor", "kapur",
  "kapoor", "dhoop", "dhup", "puja", "pooja", "sindoor", "sindur", "chandan",
  "kalash", "kalas", "bansuri", "flute", "damaru", "tilak", "ghee", "batta",
  "samagri", "packet", "pack", "box", "piece", "pooja samagri",
];

/**
 * Stock-photo and clipart sites. Their images are watermarked and are not
 * product photographs, so they are never used.
 */
const BLOCKED_DOMAINS = [
  "dreamstime", "shutterstock", "alamy", "istockphoto", "gettyimages",
  "123rf", "depositphotos", "vectorstock", "freepik", "pngtree", "clipart",
  "vecteezy", "canstockphoto", "bigstockphoto", "pinimg",
];

/**
 * Open Food Facts is only trusted for incense and camphor, where it sometimes
 * holds a genuine branded packet.
 */
function mustIncludeFor(name) {
  if (/\b(kapur|camphor)\b/i.test(name)) return "camphor";
  if (/\b(agarbatti|incense|champa|chandan|tulsi|nag|mangaldeep|dhoop|cone)\b/i.test(name)) {
    return "incense";
  }
  return null;
}

/**
 * Hand-written queries for products whose shelf name does not appear in any
 * online listing. They are only used when the automatic query comes up empty,
 * and the usual title relevance check still applies to the results.
 */
const QUERY_OVERRIDES = {
  "Aarsha Baking Powder": "Aarsha baking powder packet",
  "Bnb Baking Powder 100 g": "BNB baking powder packet",
  "Bambino Vermiceli 150 g": "Bambino vermicelli 150 g packet",
  "Bhaleswor Dalmot": "Bhaleswor dalmot snack packet",
  "Bhaleswor Peanut 1 kg": "Bhaleswor peanut packet",
  "Chatta Mass 500 g": "chatta mass grocery Nepal",
  "Evt Dry Mango": "EVT dried mango packet",
  "Hariom Soyabean": "Hariom soyabean packet",
  "Hdr Soan Papad 200 g": "HDR soan papad",
  "Healthy Corn Flour 200 g": "Healthy corn flour packet Nepal",
  "Himalayan Lapsi Dhulo 200 g": "Himalayan lapsi powder 200 g",
  "Himalayan Lapsi Dhulo 500 g": "Himalayan lapsi powder 500 g",
  "Jauko Satu 500 g": "jau sattu 500 g",
  "Kitchen Chef 250 g": "Kitchen Chef masala packet",
  "Makai Chayakhla 800 g": "makai chayakhla",
  "Manali Besan 180 g": "Manali besan 180 g",
  "Mass Daal 1 kg": "Mass daal 1 kg Nepal",
  "Mass Daal 500 g": "Mass daal 500 g Nepal",
  "Nepal Top Soyabean": "Nepal Top soyabean packet",
  "Sunder Hing Chana": "Sunder hing chana packet",
  "Sunder Soan Papad 100 g": "Sunder soan papad 100 g",
  "Sunder Soan Papad 200 g": "Sunder soan papad 200 g",
  "Anish Chowmin Masala": "Anish chowmin masala packet",
  "Bam Pasta Spring 675 g": "BAM pasta spring 675 g",
  "Bambino Pasta Spr 350 g": "Bambino pasta spirals 350 g",
  "Gajjabako Piro": "Gajjabako piro noodles",
  "Gajjabako Piro (Box)": "Gajjabako piro noodles box",
  "Puorr Chicken Soup": "Puorr chicken soup",
  "Rara (Carton)": "Rara noodles carton",
  "Sinka Chowmin": "Sinka chowmein noodles",
  "Soyam Kema Noodles": "Soyam kema noodles",
  "Barambar Peanut Cookies Big": "Barambar peanut cookies",
  "Barambar Peanut Cookies Small": "Barambar peanut cookies",
  "Bardanko Digestive": "Bardan digestive biscuit",
  "Brittinia Marie Gold 300 g": "Britannia Marie Gold 300 g",
  "Poteato Chipscuit 90 g": "Potato chipscuit biscuit",
  "Sunder Atta Rusk": "Sunder atta rusk",
  "Sunder Digestive 0sugar 250 g": "Sunder sugar free digestive 250 g",
  "Sunder Suji Rusl": "Sunder suji rusk",
  "Top Herb 200 g": "Top Herb biscuit 200 g",
  "Top Herb 57 g": "Top Herb biscuit 57 g",
};

function buildQuery(name, category = CATEGORY) {
  if (QUERY_OVERRIDES[name]) return QUERY_OVERRIDES[name];
  if (category !== "Puja Samagri") {
    return `${name} ${CATEGORY_SUFFIX[category] || "product photo"}`;
  }
  for (const [pattern, suffix] of QUERY_RULES) {
    if (pattern.test(name)) return `${name} ${suffix}`;
  }
  return `${name} ${DEFAULT_SUFFIX}`;
}

/** Meaningful words of a product name, used to judge a search result. */
function nameTokens(name) {
  return String(name)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 3 && !/^\d+$/.test(token) && !NAME_STOPWORDS.has(token));
}

/**
 * Nepali/Romanized shelf words and their English equivalents. A title may say
 * "Rice" where the product name says "Chamal", so each token is accepted when
 * either it or one of its translations appears in the title.
 */
const TOKEN_SYNONYMS = {
  chamal: ["rice"],
  chawal: ["rice"],
  chiura: ["beaten rice", "rice"],
  manbhog: ["rice"],
  meenbhog: ["rice"],
  dal: ["lentil", "lentils", "pulse"],
  daal: ["lentil", "lentils", "pulse"],
  mung: ["moong"],
  musuro: ["masoor"],
  chana: ["chickpea", "gram"],
  quati: ["kwati"],
  dalmot: ["bhatmas", "snack mix"],
  chini: ["sugar"],
  shakar: ["jaggery", "sugar"],
  gud: ["jaggery"],
  misri: ["mishri", "sugar"],
  nun: ["salt"],
  namak: ["salt"],
  tel: ["oil"],
  masala: ["spice", "spices"],
  dudh: ["milk"],
  bhaisi: ["buffalo"],
  chiya: ["tea"],
  pyaj: ["onion"],
  alu: ["potato"],
  ata: ["flour"],
  aata: ["flour"],
  manda: ["flour"],
  pitho: ["flour"],
  maida: ["flour"],
  besan: ["gram flour"],
  sooji: ["semolina", "suji"],
  makai: ["corn", "maize"],
  khursani: ["chilli", "chili"],
  mirch: ["chilli", "chili"],
  dahi: ["curd", "yogurt"],
  mohi: ["butter"],
  nauni: ["butter"],
  aalas: ["flax"],
  jawno: ["oats", "oat"],
  jau: ["barley"],
  jauko: ["barley", "jau"],
  satu: ["sattu"],
  dhulo: ["powder"],
  brittinia: ["britannia"],
  poteato: ["potato"],
  rusl: ["rusk"],
  nariwol: ["coconut"],
  shabhudhana: ["sabudana", "sago", "tapioca"],
  kereyo: ["banana"],
  hario: ["green"],
  seto: ["white"],
  kalo: ["black"],
  rato: ["red"],
  kacho: ["raw"],
  kailo: ["sesame"],
  til: ["sesame"],
  haldi: ["turmeric"],
  jeera: ["cumin"],
  dhaniya: ["coriander"],
  lehsun: ["garlic"],
  adrak: ["ginger"],
};

/**
 * Title words that mean the result is a photo of something else: a uniform,
 * a logo, a machine or a stock graphic. Word-boundary matched, so "cap" does
 * not reject "capsicum".
 */
const NEGATIVE_TITLE_WORDS = [
  "cap", "hat", "uniform", "tattoo", "logo", "sticker", "poster", "wallpaper",
  "clipart", "vector", "machine", "packaging machine", "flow pack", "trayless",
  "packing machine", "label", "banner", "icon",
];

/** True when this name word (or one of its translations) is in the title. */
function tokenMatches(token, text) {
  const hasWord = (word) => new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(text);
  if (hasWord(token)) return true;
  if ((TOKEN_SYNONYMS[token] || []).some(hasWord)) return true;

  // Catalogue names contain typos ("Colgate Strond Teeth", "Susilk", "Maagi"),
  // and no listing will ever spell them the same way. A short edit distance
  // recovers the real product instead of rejecting every result.
  if (token.length < 5) return false;
  const limit = token.length >= 7 ? 2 : 1;
  for (const word of text.split(/[^a-z0-9]+/)) {
    if (word.length < 4 || Math.abs(word.length - token.length) > limit) continue;
    if (withinEditDistance(token, word, limit)) return true;
  }
  return false;
}

/** Bounded Levenshtein distance; titles are short, so a full matrix is fine. */
function withinEditDistance(a, b, max) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > max) return false;

  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
    }
    previous = current;
  }
  return previous[b.length] <= max;
}

/**
 * True when a title looks like this product and the URL is not a stock site.
 * Puja items are matched against the hand-written RELEVANT_WORDS list; every
 * other category must mention every meaningful word of the product name (with
 * Nepali words translated), so "Apple Chamal" cannot match a photo of apples
 * because the title never says rice.
 */
function isAcceptableResult(title, imageUrl, name, category = CATEGORY) {
  const text = String(title || "").toLowerCase();
  const url = String(imageUrl || "").toLowerCase();

  if (BLOCKED_DOMAINS.some((domain) => url.includes(domain) || text.includes(domain))) {
    return false;
  }

  if (category === "Puja Samagri") {
    return RELEVANT_WORDS.some((word) => text.includes(word));
  }

  const isWholeWord = (word) =>
    new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(text);
  if (NEGATIVE_TITLE_WORDS.some(isWholeWord)) return false;

  const tokens = nameTokens(name);
  if (tokens.length === 0) return true;
  return tokens.every((token) => tokenMatches(token, text));
}

// ---------------------------------------------------------------------------
// Filenames
// ---------------------------------------------------------------------------

/**
 * Safe filename from a product name comes from lib/imagePipeline so the
 * publisher can find the file this script saved. The extension is added later
 * once the real image type is known.
 */

/** First free path for this stem, appending _1, _2 ... when the name repeats. */
function reservePath(stem, ext) {
  let candidate = path.join(IMAGE_DIR, `${stem}.${ext}`);
  let counter = 1;
  while (fs.existsSync(candidate)) {
    candidate = path.join(IMAGE_DIR, `${stem}_${counter}.${ext}`);
    counter += 1;
  }
  return candidate;
}

// ---------------------------------------------------------------------------
// Image validation
// ---------------------------------------------------------------------------

const EXT_BY_MIME = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/**
 * Reads the pixel size straight out of the file header. Returns null when the
 * format is not recognised, in which case the byte-size check is the only guard.
 */
function dimensions(buffer) {
  // PNG: IHDR width/height are big-endian 32-bit at offsets 16 and 20.
  if (buffer.length > 24 && buffer.toString("ascii", 1, 4) === "PNG") {
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  }

  // GIF: logical screen size, little-endian at offsets 6 and 8.
  if (buffer.length > 10 && buffer.toString("ascii", 0, 3) === "GIF") {
    return { width: buffer.readUInt16LE(6), height: buffer.readUInt16LE(8) };
  }

  // WebP VP8X: canvas size is 24-bit little-endian, minus one.
  if (buffer.length > 30 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") {
    if (buffer.toString("ascii", 12, 16) === "VP8X") {
      const width = 1 + (buffer[24] | (buffer[25] << 8) | (buffer[26] << 16));
      const height = 1 + (buffer[27] | (buffer[28] << 8) | (buffer[29] << 16));
      return { width, height };
    }
    return null;
  }

  // JPEG: walk the marker segments looking for a start-of-frame.
  if (buffer.length > 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset < buffer.length - 9) {
      if (buffer[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      const marker = buffer[offset + 1];
      const isFrame =
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf);
      if (isFrame) {
        return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
      }
      const length = buffer.readUInt16BE(offset + 2);
      if (length <= 0) break;
      offset += 2 + length;
    }
  }

  return null;
}

/**
 * A download is only accepted when it is a real, reasonably sized raster image.
 * Without this the script happily saves site logos, tracking pixels and HTML
 * error pages that happened to return 200.
 */
function inspectImage(buffer, contentType) {
  const mime = String(contentType || "").split(";")[0].trim().toLowerCase();

  if (mime.includes("svg")) return { ok: false, reason: "svg" };
  if (mime.startsWith("text/") || mime.includes("html")) return { ok: false, reason: "not an image" };

  const ext = EXT_BY_MIME[mime];
  if (!ext) return { ok: false, reason: `mime ${mime || "unknown"}` };

  if (buffer.length < MIN_BYTES) return { ok: false, reason: `too small (${buffer.length}b)` };

  const size = dimensions(buffer);
  if (size) {
    if (size.width < MIN_EDGE || size.height < MIN_EDGE) {
      return { ok: false, reason: `tiny ${size.width}x${size.height}` };
    }
    // Extremely wide banners are almost always site furniture, not a product.
    if (size.width / size.height > 3 || size.height / size.width > 3) {
      return { ok: false, reason: `odd ratio ${size.width}x${size.height}` };
    }
  }

  return { ok: true, ext, size };
}

// ---------------------------------------------------------------------------
// Sources
// ---------------------------------------------------------------------------

/**
 * Open Food Facts. The legacy cgi/search.pl endpoint answers 503 for anonymous
 * callers, so the newer search service is used. Only `image_front_url` is
 * accepted - a plain `image_url` there is usually an ingredient or nutrition
 * panel - and the result must mention `mustInclude` in its name or categories.
 */
async function openFoodFactsUrl(name, mustInclude) {
  const url = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(name)}&page_size=10`;
  const response = await fetch(url, {
    headers: { "User-Agent": "KalkiStoreImageBot/1.0 (contact@kalki.store)" },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) return null;

  const data = await response.json();
  for (const hit of data.hits || []) {
    const candidate = hit.image_front_url;
    if (!candidate) continue;

    const haystack = `${hit.product_name || ""} ${(hit.categories || "")}`.toLowerCase();
    if (mustInclude && !haystack.includes(mustInclude)) continue;
    return { url: candidate, title: hit.product_name || "" };
  }
  return null;
}

/**
 * Bing's async image fragment. The public /images/search page is a JavaScript
 * shell, but /images/async returns the result markup directly, with each result
 * embedded as a JSON `m` attribute holding `t` (title) and `murl` (media URL).
 */
async function bingResults(query, { attempt = 0 } = {}) {
  const url =
    `https://www.bing.com/images/async?q=${encodeURIComponent(query)}` +
    `&first=0&count=35&mkt=en-US&safeSearch=Off&adlt=off`;

  const wait = EMPTY_RETRY_DELAYS_MS[attempt];

  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, "Accept-Language": "en-US,en;q=0.9" },
    signal: AbortSignal.timeout(25000),
  });
  if (!response.ok) {
    if (wait === undefined) return [];
    await sleep(wait);
    return bingResults(query, { attempt: attempt + 1 });
  }

  const html = await response.text();
  const results = [];

  for (const match of html.matchAll(/m="(\{&quot;.*?&quot;\})"/g)) {
    const raw = match[1].replace(/&quot;/g, '"').replace(/&amp;/g, "&");
    try {
      const item = JSON.parse(raw);
      if (item.murl) results.push({ title: item.t || "", url: item.murl });
    } catch {
      // A malformed attribute is skipped rather than failing the whole search.
    }
  }

  // An empty payload is a throttle signal; waiting it out usually recovers.
  if (results.length === 0 && wait !== undefined) {
    await sleep(wait);
    return bingResults(query, { attempt: attempt + 1 });
  }

  return results;
}

/** Downloads and validates one URL. Returns null when it is not usable. */
async function tryDownload(url) {
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "image/*,*/*" },
      redirect: "follow",
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) return null;

    const buffer = Buffer.from(await response.arrayBuffer());
    const check = inspectImage(buffer, response.headers.get("content-type"));
    if (!check.ok) return null;

    return { buffer, ext: check.ext, size: check.size };
  } catch {
    return null;
  }
}

/**
 * Tries candidates in order and returns the first that downloads as a valid
 * image which has not already been used for another product. Without the hash
 * check two similar products happily receive the same photo - searching for
 * "Damaru Mato" and "Damaru Plastic" returned one identical image for both.
 */
async function firstWorkingDownload(candidates, usedHashes) {
  let tried = 0;
  for (const candidate of candidates.slice(0, MAX_CANDIDATES)) {
    tried += 1;
    const result = await tryDownload(candidate.url);
    if (!result) {
      await sleep(300);
      continue;
    }

    const hash = crypto.createHash("sha256").update(result.buffer).digest("hex");
    if (usedHashes.has(hash)) {
      await sleep(300);
      continue;
    }

    return { ...result, hash, url: candidate.url, title: candidate.title };
  }
  return { failed: true, tried };
}

// ---------------------------------------------------------------------------
// Log file
// ---------------------------------------------------------------------------

const LOG_HEADER = ["product_name", "image_path", "source"];

function ensureLog() {
  if (!fs.existsSync(LOG_FILE)) {
    fs.writeFileSync(LOG_FILE, `\uFEFF${LOG_HEADER.join(",")}\n`, "utf8");
  }
}

function csvCell(value) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Appended immediately after each product so an interrupted run keeps its work. */
function appendLog(row) {
  const line = `${[row.product_name, row.image_path, row.source].map(csvCell).join(",")}\n`;
  fs.appendFileSync(LOG_FILE, line, "utf8");
}

function readLog() {
  if (!fs.existsSync(LOG_FILE)) return [];
  return readCsvFile(LOG_FILE);
}

/** Hashes of files already on disk, so a resume never repeats an existing photo. */
function existingHashes() {
  const hashes = new Set();
  if (!fs.existsSync(IMAGE_DIR)) return hashes;
  for (const entry of fs.readdirSync(IMAGE_DIR)) {
    if (!/\.(jpg|jpeg|png|webp)$/i.test(entry)) continue;
    try {
      const buffer = fs.readFileSync(path.join(IMAGE_DIR, entry));
      hashes.add(crypto.createHash("sha256").update(buffer).digest("hex"));
    } catch {
      // An unreadable file simply does not contribute a hash.
    }
  }
  return hashes;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

/**
 * Products the shop currently renders without a photo. Mongo is the only place
 * `imageUrl` exists - the catalog CSV does not carry it - so `--pending` reads
 * the database and falls back to the CSV for the category name (which the
 * search query needs).
 */
async function pendingProducts() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) {
    console.error("--pending needs MONGO_URI. Add it to .env.local first.");
    process.exit(1);
  }

  const categoryByName = new Map(
    readCsvFile(CATALOG).map((row) => [row.name_en, row.category])
  );

  const { MongoClient } = require("mongodb");
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const docs = await client
      .db(process.env.MONGO_DB_NAME || "kalki-store")
      .collection("products")
      .find({
        $or: [{ imageUrl: { $exists: false } }, { imageUrl: "" }, { imageUrl: null }],
      })
      .project({ name_en: 1 })
      .sort({ name_en: 1 })
      .toArray();

    const products = [];
    const unknown = [];
    for (const doc of docs) {
      const category = categoryByName.get(doc.name_en);
      if (category) products.push({ name_en: doc.name_en, category });
      else unknown.push(doc.name_en);
    }
    return { products, unknown };
  } finally {
    await client.close();
  }
}

async function main() {
  if (!fs.existsSync(CATALOG)) {
    console.error(`Missing catalog: ${path.relative(ROOT, CATALOG)}`);
    process.exit(1);
  }

  fs.mkdirSync(IMAGE_DIR, { recursive: true });
  ensureLog();

  let products;
  let unknownCategory = [];

  if (PENDING) {
    const pending = await pendingProducts();
    products = pending.products;
    unknownCategory = pending.unknown;
  } else {
    products = readCsvFile(CATALOG).filter((row) => row.category === CATEGORY);
  }
  if (LIMIT > 0) products = products.slice(0, LIMIT);

  const alreadyLogged = new Map(readLog().map((row) => [row.product_name, row]));
  const usedHashes = existingHashes();

  console.log(`Scope    : ${PENDING ? "pending (no imageUrl in MongoDB)" : CATEGORY}`);
  console.log(`Products : ${products.length}`);
  console.log(`Images   : ${path.relative(ROOT, IMAGE_DIR)}`);
  console.log(`Log      : ${path.relative(ROOT, LOG_FILE)}`);
  console.log(`On disk  : ${usedHashes.size} unique images`);
  if (unknownCategory.length > 0) {
    console.log(`No cat.  : ${unknownCategory.length} (not in the catalog CSV, skipped)`);
  }
  if (alreadyLogged.size > 0) {
    console.log(`Logged   : ${alreadyLogged.size}${FORCE ? " (redoing)" : " (skipped)"}`);
  }
  console.log("");

  let found = 0;
  let skipped = 0;
  const missing = [];

  for (const [index, product] of products.entries()) {
    const name = product.name_en;
    const category = product.category || CATEGORY;
    const label = `[${index + 1}/${products.length}] ${name}`;

    // A NOT_FOUND row is retried on the next run: throttling or a bad query
    // should not permanently bury a product.
    const logged = alreadyLogged.get(name);
    if (logged && logged.image_path !== "NOT_FOUND" && !FORCE) {
      if (!PENDING) {
        skipped += 1;
        console.log(`${label} - already logged, skipped`);
        continue;
      }
      // Pending mode only cares about the database, so a photo that is already
      // on disk but not published yet must not be downloaded a second time.
      const onDisk = path.join(ROOT, "public", logged.image_path.replace(/^\//, ""));
      if (fs.existsSync(onDisk)) {
        skipped += 1;
        console.log(`${label} - already downloaded, waiting for publish`);
        continue;
      }
    }

    let saved = null;
    let source = "None";
    let viaTitle = "";

    // 1. Open Food Facts - openly licensed, but only when the product name has a
    //    word OFF actually understands.
    try {
      const mustInclude = mustIncludeFor(name);
      if (mustInclude) {
        const hit = await openFoodFactsUrl(name, mustInclude);
        if (hit) {
          const result = await firstWorkingDownload([hit], usedHashes);
          if (!result.failed) {
            const target = reservePath(safeStem(name), result.ext);
            fs.writeFileSync(target, result.buffer);
            usedHashes.add(result.hash);
            saved = `${WEB_PREFIX}/${path.basename(target)}`;
            source = "Open Food Facts";
            viaTitle = result.title;
          }
        }
      }
    } catch {
      // Falls through to the image search.
    }

    // 2. Bing Images.
    if (!saved) {
      try {
        // First the name as written, then - for non-puja categories - the
        // English translation of it, because Nepali shelf words ("Jawno",
        // "Nariwol") often do not appear in online listings.
        const queries = [buildQuery(name, category)];
        if (category !== "Puja Samagri") {
          const english = nameTokens(name)
            .map((token) => (TOKEN_SYNONYMS[token] || [token])[0])
            .join(" ");
          const suffix = CATEGORY_SUFFIX[category] || "product photo";
          if (english && english !== name.toLowerCase()) queries.push(`${english} ${suffix}`);
          // Last resort: the meaningful words alone, without the size or pack
          // words that make a Nepali shelf name unfindable ("(20)", "1/2 L").
          const bare = nameTokens(name).join(" ");
          if (bare && !queries.includes(bare)) queries.push(bare);
        }

        for (const query of queries) {
          const candidates = (await bingResults(query)).filter((item) =>
            isAcceptableResult(item.title, item.url, name, category)
          );
          if (!candidates.length) continue;
          const result = await firstWorkingDownload(candidates, usedHashes);
          if (result.failed) continue;

          const target = reservePath(safeStem(name), result.ext);
          fs.writeFileSync(target, result.buffer);
          usedHashes.add(result.hash);
          saved = `${WEB_PREFIX}/${path.basename(target)}`;
          source = "Bing Images";
          viaTitle = result.title;
          break;
        }
      } catch {
        // Falls through to NOT_FOUND.
      }
    }

    if (saved) {
      found += 1;
      appendLog({ product_name: name, image_path: saved, source });
      console.log(`${label} - ok (${source}) ${saved}`);
      if (viaTitle) console.log(`        "${String(viaTitle).slice(0, 78)}"`);
    } else {
      missing.push(name);
      appendLog({ product_name: name, image_path: "NOT_FOUND", source: "None" });
      console.log(`${label} - NOT_FOUND`);
    }

    await sleep(DELAY_MS);
  }

  console.log("");
  console.log(`Found   : ${found}`);
  console.log(`Missing : ${missing.length}`);
  if (skipped > 0) console.log(`Skipped : ${skipped}`);
  if (missing.length > 0) {
    console.log("");
    console.log("Could not find an image for:");
    for (const name of missing) console.log(`  - ${name}`);
  }
}

main().catch((error) => {
  console.error("Fatal:", error.message);
  process.exit(1);
});
