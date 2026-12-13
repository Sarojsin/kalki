"use strict";

/** Shared CSV helpers for the product-import scripts and analysis. */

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
    } else if (char !== "\r") {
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
  if (rows.length === 0) return [];
  const [header, ...body] = rows;
  return body.map((cells) => {
    const record = {};
    header.forEach((key, index) => {
      record[key.trim()] = (cells[index] ?? "").trim();
    });
    return record;
  });
}

function readCsvFile(filePath) {
  const fs = require("fs");
  return toRecords(parseCsv(fs.readFileSync(filePath, "utf8")));
}

/** One CSV cell, quoted only when it has to be. */
function toCsvCell(value) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Writes a report CSV with a BOM so Excel opens Nepali product names correctly.
 * `rows` are objects keyed by the header names.
 */
function writeCsvFile(filePath, header, rows) {
  const fs = require("fs");
  const lines = [header.map(toCsvCell).join(",")];
  for (const row of rows) lines.push(header.map((key) => toCsvCell(row[key])).join(","));
  fs.writeFileSync(filePath, `\uFEFF${lines.join("\n")}\n`, "utf8");
}

module.exports = { parseCsv, toRecords, readCsvFile, toCsvCell, writeCsvFile };
