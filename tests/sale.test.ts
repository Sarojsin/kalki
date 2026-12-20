import { describe, expect, it } from "vitest";
import {
  countdownParts,
  discountPercent,
  formatCountdown,
  isSaleLive,
  kathmanduLocalToUtcIso,
  saleEndMs,
  saleStatus,
  toKathmanduInputValue,
} from "@/lib/sale";
import { saleInputSchema, saleUpdateSchema } from "@/lib/validation";
import en from "../messages/en.json";
import ne from "../messages/ne.json";

describe("sale helpers", () => {
  it("computes a whole-percent discount and ignores invalid prices", () => {
    expect(discountPercent(100, 60)).toBe(40);
    expect(discountPercent(99, 66)).toBe(33);
    expect(discountPercent(100, 100)).toBe(0);
    expect(discountPercent(100, 120)).toBe(0);
    expect(discountPercent(0, 0)).toBe(0);
    expect(discountPercent(Number.NaN, 10)).toBe(0);
  });

  it("treats a sale as live only while active and before its end time", () => {
    const now = Date.parse("2026-12-20T10:00:00.000Z");
    const base = {
      originalPrice: 100,
      salePrice: 60,
      active: true,
    };
    expect(isSaleLive({ ...base, saleEndsAt: "2026-12-20T11:00:00.000Z" }, now)).toBe(
      true
    );
    expect(isSaleLive({ ...base, saleEndsAt: "2026-12-20T09:00:00.000Z" }, now)).toBe(
      false
    );
    expect(isSaleLive({ ...base, saleEndsAt: "2026-12-20T10:00:00.000Z" }, now)).toBe(
      false
    );
    expect(
      isSaleLive(
        { ...base, active: false, saleEndsAt: "2026-12-20T11:00:00.000Z" },
        now
      )
    ).toBe(false);
    expect(isSaleLive({ ...base, saleEndsAt: "not a date" }, now)).toBe(false);
    expect(saleEndMs({ saleEndsAt: new Date(now) })).toBe(now);
  });

  it("derives the admin status chip", () => {
    const now = Date.parse("2026-12-20T10:00:00.000Z");
    const future = "2026-12-21T10:00:00.000Z";
    const past = "2026-12-19T10:00:00.000Z";
    expect(saleStatus({ saleEndsAt: future, active: true, inStock: true }, now)).toBe(
      "live"
    );
    expect(saleStatus({ saleEndsAt: future, active: true, inStock: false }, now)).toBe(
      "soldOut"
    );
    expect(saleStatus({ saleEndsAt: future, active: false, inStock: true }, now)).toBe(
      "hidden"
    );
    // An ended sale stays ended even if it was also hidden or sold out.
    expect(saleStatus({ saleEndsAt: past, active: false, inStock: false }, now)).toBe(
      "ended"
    );
  });

  it("formats the countdown with days only when needed", () => {
    const now = Date.parse("2026-12-20T10:00:00.000Z");
    const twoDays = countdownParts(now + ((2 * 24 + 5) * 3600 + 12 * 60 + 30) * 1000, now);
    expect(twoDays).toMatchObject({
      days: 2,
      hours: 5,
      minutes: 12,
      seconds: 30,
      expired: false,
    });
    expect(formatCountdown(twoDays)).toBe("2d 05:12:30");

    const short = countdownParts(now + 90 * 1000, now);
    expect(formatCountdown(short)).toBe("00:01:30");

    // Fractional seconds round up so the timer never shows 00:00:00 early.
    const rounding = countdownParts(now + 1500, now);
    expect(rounding.seconds).toBe(2);

    const expired = countdownParts(now - 1, now);
    expect(expired.expired).toBe(true);
    expect(formatCountdown(expired)).toBe("00:00:00");
    expect(countdownParts(Number.NaN, now).expired).toBe(true);
  });

  it("converts between Nepal local time inputs and UTC timestamps", () => {
    expect(kathmanduLocalToUtcIso("2026-12-25T20:00")).toBe(
      "2026-12-25T14:15:00.000Z"
    );
    expect(kathmanduLocalToUtcIso("not a date")).toBeNull();
    expect(toKathmanduInputValue("2026-12-25T14:15:00.000Z")).toBe(
      "2026-12-25T20:00"
    );
  });
});

describe("sale validation", () => {
  const future = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const past = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const valid = {
    name_en: "Rice 5 kg",
    unit: "1 bag",
    originalPrice: 1000,
    salePrice: 850,
    saleEndsAt: future,
  };

  it("accepts a sale with a lower sale price and a future end", () => {
    const parsed = saleInputSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.name_ne).toBe("");
      expect(parsed.data.active).toBe(true);
      expect(parsed.data.inStock).toBe(true);
    }
  });

  it("rejects a sale price that is not lower than the original price", () => {
    expect(
      saleInputSchema.safeParse({ ...valid, salePrice: 1000 }).success
    ).toBe(false);
    expect(
      saleInputSchema.safeParse({ ...valid, salePrice: 1200 }).success
    ).toBe(false);
  });

  it("rejects a sale that ends in the past", () => {
    expect(
      saleInputSchema.safeParse({ ...valid, saleEndsAt: past }).success
    ).toBe(false);
  });

  it("lets a partial update carry only the fields that changed", () => {
    const parsed = saleUpdateSchema.safeParse({ active: false });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data).toEqual({ active: false });
    expect(
      saleUpdateSchema.safeParse({ saleEndsAt: "nope" }).success
    ).toBe(false);
  });
});

describe("sale translations", () => {
  it("has every sale string in both languages", () => {
    const keys = [
      "tag",
      "percentOff",
      "originalPrice",
      "endsIn",
      "ended",
      "soldOut",
      "save",
      "expiredNotice",
    ];
    for (const locale of [en, ne] as const) {
      expect(locale.home.onSale).toBeTruthy();
      for (const key of keys) {
        expect(
          (locale.sale as Record<string, string>)[key],
          key
        ).toBeTruthy();
      }
      expect(locale.sale.expiredNotice).toContain("{count, plural");
    }
    expect(Object.keys(ne.sale).sort()).toEqual(Object.keys(en.sale).sort());
  });
});
