"use strict";

/**
 * Shared image helpers for the fetch -> compress -> upload -> publish flow.
 *
 * The storefront renders `product.imageUrl` directly, so a product photo has to
 * exist somewhere public. Two storages are in use, on purpose:
 *
 *   - catalogue photos live in the repository under `public/images/products`
 *     and are shipped in the container image, so they cost no Cloudinary quota;
 *   - photos fetched later are uploaded to Cloudinary, because the container
 *     filesystem is ephemeral and admin uploads already go there.
 *
 * Compression happens once, here, and the same buffer is used both for the
 * local copy and for the Cloudinary upload, so the two never drift.
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..", "..");
const PRODUCT_IMAGE_DIR = path.join(ROOT, "public", "images", "products");
const CLOUDINARY_FOLDER = "kalki-store/products";

const DEFAULT_MAX_EDGE = 1000;
const DEFAULT_QUALITY = 78;

const EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

function loadSharp() {
  try {
    return require("sharp");
  } catch {
    console.error("Missing dependency: sharp. Run `npm install` first.");
    process.exit(1);
  }
}

/** Cloudinary only accepts letters, digits and these three separators. */
function slugify(name) {
  return String(name)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\+/g, " plus ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "product";
}

/**
 * Safe filename stem for a product name: spaces become underscores, characters
 * that are illegal on Windows and Linux are dropped. The extension is added by
 * the caller once the real image type is known. Shared with the fetcher so the
 * publisher can find a photo the fetcher saved.
 */
function safeStem(name) {
  return String(name)
    .replace(/[\\/:*?"<>|]/g, "")
    .replace(/[’'`]/g, "")
    .replace(/&/g, "and")
    .replace(/\+/g, "plus")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 80);
}

/** Local filesystem path for a web path like `/images/products/Foo.jpg`. */
function publicPathFor(webPath) {
  const relative = String(webPath || "").replace(/^\/+/, "");
  if (!relative) return null;
  return path.join(ROOT, "public", relative);
}

/**
 * Every file on disk that could belong to this product name. The fetcher
 * appends `_1`, `_2` when two products share a stem, so all of them are
 * returned and the caller takes the first.
 */
function localCandidatesFor(name) {
  const stem = safeStem(name);
  if (!stem || !fs.existsSync(PRODUCT_IMAGE_DIR)) return [];
  const wanted = new RegExp(
    `^${stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(_\\d+)?\\.(jpg|jpeg|png|webp)$`,
    "i"
  );
  return fs
    .readdirSync(PRODUCT_IMAGE_DIR)
    .filter((entry) => wanted.test(entry))
    .sort()
    .map((entry) => path.join(PRODUCT_IMAGE_DIR, entry));
}

/**
 * Shrinks one image and returns the bytes to store.
 *
 * The output format follows the input extension: renaming would break
 * `data/product_images_log.csv` and any `imageUrl` that still points at the
 * local file. WebP is handled separately because Cloudinary converts to WebP
 * on upload anyway.
 */
async function compressFile(file, { maxEdge = DEFAULT_MAX_EDGE, quality = DEFAULT_QUALITY } = {}) {
  const sharp = loadSharp();
  const ext = path.extname(file).toLowerCase();
  if (!EXTENSIONS.has(ext)) throw new Error(`unsupported extension ${ext || "(none)"}`);

  const before = fs.statSync(file).size;
  let pipeline = sharp(file, { failOn: "none" })
    .rotate()
    .resize({
      width: maxEdge,
      height: maxEdge,
      fit: "inside",
      withoutEnlargement: true,
    });

  if (ext === ".png") {
    pipeline = pipeline.png({
      compressionLevel: 9,
      palette: true,
      quality: quality + 6,
      effort: 10,
    });
  } else if (ext === ".webp") {
    pipeline = pipeline.webp({ quality: quality + 4, effort: 6 });
  } else {
    pipeline = pipeline.jpeg({
      quality,
      mozjpeg: true,
      progressive: true,
      chromaSubsampling: "4:2:0",
    });
  }

  const { data, info } = await pipeline.toBuffer({ resolveWithObject: true });
  return {
    buffer: data,
    bytesBefore: before,
    bytesAfter: data.length,
    width: info.width,
    height: info.height,
    format: info.format,
    extension: ext,
  };
}

/** Converts any accepted image to WebP - the format Cloudinary stores. */
async function toWebp(file, { maxEdge = DEFAULT_MAX_EDGE, quality = DEFAULT_QUALITY } = {}) {
  const sharp = loadSharp();
  const { data, info } = await sharp(file, { failOn: "none" })
    .rotate()
    .resize({ width: maxEdge, height: maxEdge, fit: "inside", withoutEnlargement: true })
    .webp({ quality, effort: 6 })
    .toBuffer({ resolveWithObject: true });
  return { buffer: data, width: info.width, height: info.height };
}

function getCloudinary() {
  const cloudinary = require("cloudinary").v2;
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET are not all set"
    );
  }
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
  return cloudinary;
}

/**
 * Uploads one buffer. `public_id` is derived from the product name, so running
 * the pipeline twice overwrites the same asset instead of leaving orphans
 * behind - which also keeps the 25-credit free plan tidy.
 */
function uploadBuffer(buffer, { publicId, folder = CLOUDINARY_FOLDER }) {
  const cloudinary = getCloudinary();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: "image",
        format: "webp",
        overwrite: true,
        invalidate: true,
        unique_filename: false,
        use_filename: false,
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );
    stream.end(buffer);
  });
}

/** Best-effort in-place write; Windows security filters sometimes reject it. */
function writeFileRetry(file, buffer, attempts = 4) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      fs.writeFileSync(file, buffer);
      return true;
    } catch (error) {
      if (attempt === attempts - 1) {
        console.warn(`  ! could not shrink ${path.basename(file)} (${error.code || "UNKNOWN"})`);
        return false;
      }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 150 * (attempt + 1));
    }
  }
  return false;
}

/** "Bing Images" -> "bing", so the DB value is stable and lowercase. */
function sourceSlug(source) {
  const text = String(source || "").toLowerCase();
  if (text.includes("open food facts")) return "open-food-facts";
  if (text.includes("bing")) return "bing";
  if (text.includes("manual") || text.includes("upload")) return "manual";
  return text ? slugify(text) : "unknown";
}

module.exports = {
  ROOT,
  PRODUCT_IMAGE_DIR,
  CLOUDINARY_FOLDER,
  DEFAULT_MAX_EDGE,
  DEFAULT_QUALITY,
  slugify,
  safeStem,
  publicPathFor,
  localCandidatesFor,
  compressFile,
  toWebp,
  getCloudinary,
  uploadBuffer,
  writeFileRetry,
  sourceSlug,
};
