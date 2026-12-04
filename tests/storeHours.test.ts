import { describe, expect, it } from "vitest";
import { isStoreOpen, type StoreHours } from "@/lib/storeHours";

function hours(overrides: Partial<StoreHours["days"]> = {}): StoreHours {
  const day = { open: "07:00", close: "21:00", closed: false };
  return {
    timezone: "Asia/Kathmandu",
    days: {
      mon: day,
      tue: day,
      wed: day,
      thu: day,
      fri: day,
      sat: day,
      sun: day,
      ...overrides,
    },
  };
}

describe("isStoreOpen", () => {
  // 2026-01-01 is a Thursday. NPT is UTC+5:45.
  const thursdayMorning = new Date("2026-01-01T02:00:00Z"); // 07:45 NPT
  const thursdayLate = new Date("2026-01-01T15:30:00Z"); // 21:15 NPT
  const thursdayEarly = new Date("2026-01-01T00:30:00Z"); // 06:15 NPT

  it("is open inside store hours", () => {
    expect(isStoreOpen({ storeHours: hours() }, thursdayMorning).open).toBe(true);
  });

  it("is closed after closing time", () => {
    const result = isStoreOpen({ storeHours: hours() }, thursdayLate);
    expect(result.open).toBe(false);
    expect(result.reason).toBe("outside_hours");
  });

  it("is closed before opening time", () => {
    const result = isStoreOpen({ storeHours: hours() }, thursdayEarly);
    expect(result.open).toBe(false);
    expect(result.reason).toBe("outside_hours");
  });

  it("respects the manual closed toggle above everything else", () => {
    const result = isStoreOpen(
      { storeHours: hours(), manuallyClosed: true },
      thursdayMorning
    );
    expect(result.open).toBe(false);
    expect(result.reason).toBe("manually_closed");
  });

  it("respects a closed weekday", () => {
    const result = isStoreOpen(
      { storeHours: hours({ thu: { open: "07:00", close: "21:00", closed: true } }) },
      thursdayMorning
    );
    expect(result.open).toBe(false);
    expect(result.reason).toBe("day_closed");
  });

  it("treats closing time as exclusive", () => {
    const atClose = new Date("2026-01-01T15:15:00Z"); // 21:00 NPT exactly
    expect(isStoreOpen({ storeHours: hours() }, atClose).open).toBe(false);
  });

  it("treats opening time as inclusive", () => {
    const atOpen = new Date("2026-01-01T01:15:00Z"); // 07:00 NPT exactly
    expect(isStoreOpen({ storeHours: hours() }, atOpen).open).toBe(true);
  });
});
