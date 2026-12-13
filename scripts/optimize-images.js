"use strict";

/**
 * Re-encodes product images in place so the storefront ships small files.
 *
 * Filenames and extensions are preserved on purpose: `data/product_images_log.csv`
 * and the `products.imageUrl` field store paths like `/images/products/Foo.jpg`,
 * so shrinking bytes must not rename anything.
 *
 * Product photos are phone shots of 2-4 MB displayed in ~300 px cards, so a
 * 1200 px long edge is still sharp on retina detail pages while cutting the
 * payload by roughly 90%.
 *
 * Usage:
 *   node scripts/optimize-images.js --dry-run
 *   node scripts/optimize-images.js
 *   node scripts/optimize-images.js --max=1600 --quality=82
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const TARGET_DIR = path.join(ROOT, "public", "images");

const args = process.argv.slice(2);
const DRY_RUN = args.includes("--dry-run");
const argValue = (name, fallback) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? Number(hit.split("=")[1]) : fallback;
};
const MAX_EDGE = argValue("max", 1200);
const QUALITY = argValue("quality", 78);
const EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

// Some Windows setups (security filters / cloud-backed folders) let Node read
// images but reject in-place writes with `UNKNOWN: unknown error, open`. With
// --out=<dir> the shrunk files are staged instead, and a shell step copies them
// over the originals using an API that is not blocked.
const OUT_DIR = (() => {
  const hit = args.find((a) => a.startsWith("--out="));
  return hit ? path.resolve(hit.split("=")[1]) : null;
})();

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (EXTENSIONS.has(path.extname(entry.name).toLowerCase())) out.push(full);
  }
  return out;
}

function formatMb(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

async function main() {
  let sharp;
  try {
    sharp = require("sharp");
  } catch {
    console.error("Missing dependency: sharp. Run `npm install` first.");
    process.exit(1);
  }

  if (!fs.existsSync(TARGET_DIR)) {
    console.error(`Missing directory: ${path.relative(ROOT, TARGET_DIR)}`);
    process.exit(1);
  }

  const files = walk(TARGET_DIR);
  console.log(`Directory : ${path.relative(ROOT, TARGET_DIR)}`);
  console.log(`Files     : ${files.length}`);
  console.log(`Max edge  : ${MAX_EDGE}px`);
  console.log(
    `Mode      : ${DRY_RUN ? "dry run (no writes)" : OUT_DIR ? `stage -> ${OUT_DIR}` : "write"}`
  );
  console.log("");

  let before = 0;
  let after = 0;
  let changed = 0;
  let writtenCount = 0;
  let skipped = 0;
  const failures = [];

  for (const file of files) {
    const original = fs.statSync(file).size;
    before += original;

    const ext = path.extname(file).toLowerCase();
    let pipeline = sharp(file, { failOn: "none" })
      .rotate()
      .resize({
        width: MAX_EDGE,
        height: MAX_EDGE,
        fit: "inside",
        withoutEnlargement: true,
      });

    if (ext === ".png") {
      pipeline = pipeline.png({
        compressionLevel: 9,
        palette: true,
        quality: QUALITY + 6,
        effort: 10,
      });
    } else if (ext === ".webp") {
      pipeline = pipeline.webp({ quality: QUALITY + 4, effort: 6 });
    } else {
      pipeline = pipeline.jpeg({
        quality: QUALITY,
        mozjpeg: true,
        progressive: true,
        chromaSubsampling: "4:2:0",
      });
    }

    let buffer;
    try {
      buffer = await pipeline.toBuffer();
    } catch (error) {
      failures.push(`${path.relative(ROOT, file)}: ${error.message}`);
      after += original;
      continue;
    }

    // Never make a file bigger, and never rewrite when the gain is trivial.
    if (buffer.length >= original * 0.98) {
      skipped += 1;
      after += original;
      continue;
    }

    after += buffer.length;
    changed += 1;

    if (!DRY_RUN) {
      const destination = OUT_DIR
        ? path.join(OUT_DIR, path.relative(TARGET_DIR, file))
        : file;

      // Synced folders (OneDrive) and AV scanners transiently lock files, so a
      // single EPERM is not fatal. Retry briefly, then record a real failure.
      let written = false;
      for (let attempt = 0; attempt < 4 && !written; attempt += 1) {
        try {
          if (OUT_DIR) fs.mkdirSync(path.dirname(destination), { recursive: true });
          fs.writeFileSync(destination, buffer);
          written = true;
        } catch (error) {
          if (attempt === 3) {
            failures.push(
              `${path.relative(ROOT, file)}: ${error.code || "UNKNOWN"} ${
                error.syscall || ""
              }`
            );
          } else {
            // synchronous backoff without timers
            Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 150 * (attempt + 1));
          }
        }
      }
      if (written) writtenCount += 1;
    }
  }

  console.log(`Shrunk    : ${changed}`);
  if (!DRY_RUN) console.log(`Written   : ${writtenCount}`);
  console.log(`Kept as-is: ${skipped}`);
  console.log(`Before    : ${formatMb(before)}`);
  console.log(`After     : ${formatMb(after)}`);
  console.log(
    `Saved     : ${formatMb(before - after)} (${(
      (1 - after / Math.max(before, 1)) *
      100
    ).toFixed(1)}%)`
  );
  if (failures.length > 0) {
    console.log(`Failures  : ${failures.length}`);
    for (const line of failures.slice(0, 10)) console.log(`  - ${line}`);
  }
}

main().catch((error) => {
  console.error("Fatal:", error.message);
  process.exit(1);
});
