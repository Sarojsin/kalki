"use strict";

/**
 * Exports every collection to JSON files under `backups/`.
 *
 * Why this exists: the app is stateless (all state lives in MongoDB Atlas or
 * Cloudinary), so redeploying the container never touches data. But an Atlas
 * M0 free cluster has no automatic backups, and the catalogue can always be
 * rebuilt from `data/*.csv` while customer orders cannot. Run this before any
 * risky operation and periodically once real orders arrive.
 *
 * The output contains customer PII (name, phone, address), so `backups/` is
 * gitignored - keep the files off any repository or shared drive.
 *
 * Usage:
 *   node scripts/backup-db.js
 *   node scripts/backup-db.js --out=D:\kalki-backups
 */

require("dotenv").config({ path: ".env.local" });
require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { MongoClient } = require("mongodb");

const ROOT = path.resolve(__dirname, "..");

function argValue(flag, fallback) {
  const hit = process.argv.find((arg) => arg.startsWith(`--${flag}=`));
  return hit ? hit.slice(flag.length + 3) : fallback;
}

function timestamp() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}` +
    `T${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`
  );
}

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is not set (check .env.local)");

  const dbName = process.env.MONGO_DB_NAME || "kalki-store";
  const outDir = path.resolve(
    argValue("out", path.join(ROOT, "backups")),
    timestamp()
  );

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  await client.connect();
  const db = client.db(dbName);

  const collections = await db.listCollections().toArray();
  const names = collections.map((c) => c.name).sort();

  fs.mkdirSync(outDir, { recursive: true });

  console.log(`Database : ${dbName}`);
  console.log(`Output   : ${outDir}`);
  console.log(`Collections: ${names.length}`);
  console.log("");

  let totalDocs = 0;
  let totalBytes = 0;

  for (const name of names) {
    const docs = await db.collection(name).find({}).toArray();
    const file = path.join(outDir, `${name}.json`);
    const payload = JSON.stringify(docs, null, 2);
    fs.writeFileSync(file, payload);

    const bytes = Buffer.byteLength(payload);
    totalDocs += docs.length;
    totalBytes += bytes;

    console.log(`  ${name.padEnd(20)} ${String(docs.length).padStart(5)} docs  ${(bytes / 1024).toFixed(1)} KB`);
  }

  // Index definitions are part of the schema contract (unique + TTL), and are
  // cheap to keep alongside the data.
  const indexes = {};
  for (const name of names) {
    indexes[name] = await db.collection(name).indexes();
  }
  fs.writeFileSync(
    path.join(outDir, "_indexes.json"),
    JSON.stringify(indexes, null, 2)
  );
  fs.writeFileSync(
    path.join(outDir, "_meta.json"),
    JSON.stringify(
      { database: dbName, takenAt: new Date().toISOString(), collections: names, totalDocs },
      null,
      2
    )
  );

  console.log("");
  console.log(`Total    : ${totalDocs} docs, ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
  console.log(`Done     : ${outDir}`);

  await client.close();
}

main().catch((error) => {
  console.error("Backup failed:", error.message || error);
  process.exit(1);
});
