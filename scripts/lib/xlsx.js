"use strict";

/**
 * Minimal, dependency-free XLSX reader.
 *
 * An .xlsx file is a ZIP archive of XML parts. Node ships zlib, so all we need
 * is a small ZIP central-directory walker plus the spreadsheet XML parser below.
 * Keeping this in-repo avoids adding a 10 MB Excel library for a one-off import.
 */

const zlib = require("zlib");

const EOCD_SIG = 0x06054b50;
const CEN_SIG = 0x02014b50;
const LOC_SIG = 0x04034b50;

function findEndOfCentralDirectory(buffer) {
  const min = Math.max(0, buffer.length - 22 - 0xffff);
  for (let i = buffer.length - 22; i >= min; i--) {
    if (buffer.readUInt32LE(i) === EOCD_SIG) return i;
  }
  throw new Error("Not a valid .xlsx file (no ZIP end-of-central-directory record)");
}

function readCentralDirectory(buffer) {
  const eocd = findEndOfCentralDirectory(buffer);
  const count = buffer.readUInt16LE(eocd + 10);
  let pointer = buffer.readUInt32LE(eocd + 16);
  const entries = new Map();

  for (let index = 0; index < count; index++) {
    if (buffer.readUInt32LE(pointer) !== CEN_SIG) {
      throw new Error("Corrupt ZIP central directory");
    }
    const method = buffer.readUInt16LE(pointer + 10);
    const compressedSize = buffer.readUInt32LE(pointer + 20);
    const nameLength = buffer.readUInt16LE(pointer + 28);
    const extraLength = buffer.readUInt16LE(pointer + 30);
    const commentLength = buffer.readUInt16LE(pointer + 32);
    const localOffset = buffer.readUInt32LE(pointer + 42);
    const name = buffer.toString("utf8", pointer + 46, pointer + 46 + nameLength);

    entries.set(name, { method, compressedSize, localOffset });
    pointer += 46 + nameLength + extraLength + commentLength;
  }

  return entries;
}

function readEntry(buffer, entry) {
  const header = entry.localOffset;
  if (buffer.readUInt32LE(header) !== LOC_SIG) {
    throw new Error("Corrupt ZIP local file header");
  }
  const nameLength = buffer.readUInt16LE(header + 26);
  const extraLength = buffer.readUInt16LE(header + 28);
  const start = header + 30 + nameLength + extraLength;
  const data = buffer.subarray(start, start + entry.compressedSize);

  if (entry.method === 0) return data.toString("utf8");
  if (entry.method === 8) return zlib.inflateRawSync(data).toString("utf8");
  throw new Error(`Unsupported ZIP compression method ${entry.method}`);
}

function decodeXml(value) {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&amp;/g, "&");
}

function columnToIndex(letters) {
  let index = 0;
  for (const char of letters) index = index * 26 + (char.charCodeAt(0) - 64);
  return index - 1;
}

function parseSharedStrings(xml) {
  if (!xml) return [];
  const strings = [];
  for (const match of xml.matchAll(/<si>([\s\S]*?)<\/si>/g)) {
    let text = "";
    for (const part of match[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)) text += part[1];
    strings.push(decodeXml(text));
  }
  return strings;
}

function parseSheet(xml, sharedStrings) {
  const rows = [];

  for (const rowMatch of xml.matchAll(/<row[^>]*r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g)) {
    const rowNumber = Number(rowMatch[1]);
    const cells = [];

    for (const cellMatch of rowMatch[2].matchAll(/<c([^>]*)>([\s\S]*?)<\/c>/g)) {
      const attributes = cellMatch[1];
      const body = cellMatch[2];
      const reference = attributes.match(/r="([A-Z]+)\d+"/);
      if (!reference) continue;

      const type = (attributes.match(/t="([^"]*)"/) || [])[1];
      let value = null;

      if (type === "s") {
        const raw = body.match(/<v>([\s\S]*?)<\/v>/);
        if (raw) value = sharedStrings[Number(raw[1])] ?? null;
      } else if (type === "inlineStr") {
        const inline = body.match(/<is>([\s\S]*?)<\/is>/);
        if (inline) {
          let text = "";
          for (const part of inline[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)) text += part[1];
          value = decodeXml(text);
        }
      } else if (type === "str") {
        const raw = body.match(/<v>([\s\S]*?)<\/v>/);
        if (raw) value = decodeXml(raw[1]);
      } else {
        const raw = body.match(/<v>([\s\S]*?)<\/v>/);
        if (raw) {
          const numeric = Number(raw[1]);
          value = Number.isNaN(numeric) ? decodeXml(raw[1]) : numeric;
        }
      }

      if (value === null || value === "") continue;
      cells[columnToIndex(reference[1])] = value;
    }

    rows.push({ rowNumber, cells });
  }

  return rows;
}

/**
 * Resolves sheet name -> worksheet part path using the workbook relationship map.
 */
function mapSheetParts(workbookXml, relationshipsXml) {
  const targets = new Map();
  for (const match of relationshipsXml.matchAll(
    /<Relationship[^>]*Id="([^"]*)"[^>]*Target="([^"]*)"/g
  )) {
    const target = match[2].replace(/^\/?xl\//, "");
    const part = target.startsWith("worksheets/") ? target : `worksheets/${target}`;
    targets.set(match[1], `xl/${part}`);
  }

  const sheets = [];
  for (const match of workbookXml.matchAll(
    /<sheet[^>]*name="([^"]*)"[^>]*r:id="([^"]*)"/g
  )) {
    sheets.push({
      name: decodeXml(match[1]),
      part: targets.get(match[2]),
    });
  }
  return sheets;
}

function readWorkbook(filePath) {
  const fs = require("fs");
  const buffer = fs.readFileSync(filePath);
  const entries = readCentralDirectory(buffer);
  const entry = (name) => entries.get(name) ?? null;

  const workbookEntry = entry("xl/workbook.xml");
  const relsEntry = entry("xl/_rels/workbook.xml.rels");
  if (!workbookEntry || !relsEntry) {
    throw new Error("Workbook parts are missing — is this a real .xlsx file?");
  }

  const workbookXml = readEntry(buffer, workbookEntry);
  const relationshipsXml = readEntry(buffer, relsEntry);

  const sharedEntry = entry("xl/sharedStrings.xml");
  const sharedStrings = sharedEntry
    ? parseSharedStrings(readEntry(buffer, sharedEntry))
    : [];

  const sheets = mapSheetParts(workbookXml, relationshipsXml).map((sheet) => {
    const partEntry = sheet.part ? entry(sheet.part) : null;
    return {
      name: sheet.name,
      rows: partEntry ? parseSheet(readEntry(buffer, partEntry), sharedStrings) : [],
    };
  });

  return { sheets };
}

/** Convenience: rows as plain arrays, index 0 = column A. */
function toMatrix(rows) {
  return rows.map((row) => {
    const width = row.cells.length;
    const values = new Array(width).fill(null);
    for (let index = 0; index < width; index++) {
      values[index] = row.cells[index] === undefined ? null : row.cells[index];
    }
    return { rowNumber: row.rowNumber, values };
  });
}

module.exports = { readWorkbook, toMatrix };
