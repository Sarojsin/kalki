import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { readWorkbook } from "../scripts/lib/xlsx";

const ROOT = path.resolve(__dirname, "..");
const WORKBOOK = path.join(ROOT, "Kalki Departmental Stores .xlsx");
const CSV = path.join(ROOT, "data", "kalki-products.csv");

const hasWorkbook = fs.existsSync(WORKBOOK);

describe.skipIf(!hasWorkbook)("xlsx reader", () => {
  it("reads every sheet in the source workbook", () => {
    const workbook = readWorkbook(WORKBOOK);
    const names = workbook.sheets.map((sheet) => sheet.name);

    expect(names).toContain("Sheet14");
    expect(names).toContain("product Lists");
    expect(names.length).toBe(9);
  });

  it("parses the product master into rows with cells", () => {
    const workbook = readWorkbook(WORKBOOK);
    const master = workbook.sheets.find((sheet) => sheet.name === "Sheet14");

    expect(master).toBeDefined();
    expect(master!.rows.length).toBeGreaterThan(600);

    const first = master!.rows[0].cells;
    expect(String(first[0]).toLowerCase()).toBe("productname");
    expect(String(first[1]).toLowerCase()).toBe("productcode");
  });

  it("keeps numeric prices as numbers, not strings", () => {
    const workbook = readWorkbook(WORKBOOK);
    const master = workbook.sheets.find((sheet) => sheet.name === "Sheet14")!;
    const prices = master.rows
      .map((row) => row.cells[4])
      .filter((value): value is number => typeof value === "number");

    expect(prices.length).toBeGreaterThan(500);
    expect(Math.max(...prices)).toBe(3750);
  });
});

describe("refined product export", () => {
  it("exists and has one product per row", { skip: !fs.existsSync(CSV) }, () => {
    const rows = fs
      .readFileSync(CSV, "utf8")
      .replace(/^\uFEFF/, "")
      .trim()
      .split(/\r?\n/);

    expect(rows[0]).toContain("name_en");
    expect(rows[0]).toContain("unit");
    expect(rows[0]).toContain("price");
    expect(rows[0]).toContain("category");

    const body = rows.slice(1).map((line) => line.split(","));
    expect(body.length).toBeGreaterThan(400);

    // Every row must be importable: a name, a unit and a positive whole price.
    for (const [name, unit, price] of body) {
      expect(name.trim().length).toBeGreaterThan(0);
      expect(unit.trim().length).toBeGreaterThan(0);
      const value = Number(price);
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThan(0);
    }
  });

  it("never lists the same name and unit at two different prices", { skip: !fs.existsSync(CSV) }, () => {
    const body = fs
      .readFileSync(CSV, "utf8")
      .replace(/^\uFEFF/, "")
      .trim()
      .split(/\r?\n/)
      .slice(1)
      .map((line) => line.split(","));

    const seen = new Map<string, string>();
    for (const [name, unit, price] of body) {
      const key = `${name}|${unit}`;
      const previous = seen.get(key);
      if (previous !== undefined) {
        // Same identity twice is only valid with an identical price.
        expect(price).toBe(previous);
      }
      seen.set(key, price);
    }
  });
});
