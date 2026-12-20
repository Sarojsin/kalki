import { describe, expect, it } from "vitest";
import { deliverySettingsSchema } from "@/lib/validation";
import {
  duplicateTierDistance,
  nextTierDistance,
  sortTiers,
  validateDeliveryPricing,
  type DeliveryPricingDraft,
} from "@/lib/deliveryForm";

const baseSettings = {
  maxRadiusKm: 8,
  tiers: [
    { upToKm: 2, fee: 30 },
    { upToKm: 5, fee: 60 },
    { upToKm: 8, fee: 100 },
  ],
  freeDeliveryAbove: 1500,
  storeLat: null,
  storeLng: null,
  storeHours: {
    timezone: "Asia/Kathmandu" as const,
    days: Object.fromEntries(
      ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((day) => [
        day,
        { open: "07:00", close: "21:00", closed: false },
      ])
    ),
  },
};

function draft(overrides: Partial<DeliveryPricingDraft> = {}): DeliveryPricingDraft {
  return {
    maxRadiusKm: 8,
    tiers: [
      { upToKm: 2, fee: 30 },
      { upToKm: 5, fee: 60 },
      { upToKm: 8, fee: 100 },
    ],
    freeDeliveryAbove: 1500,
    storeLat: null,
    storeLng: null,
    ...overrides,
  };
}

describe("delivery settings schema", () => {
  it("accepts the default tiers", () => {
    expect(deliverySettingsSchema.safeParse(baseSettings).success).toBe(true);
  });

  it("rejects duplicate tier distances", () => {
    const result = deliverySettingsSchema.safeParse({
      ...baseSettings,
      tiers: [
        { upToKm: 5, fee: 60 },
        { upToKm: 5, fee: 80 },
        { upToKm: 8, fee: 100 },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("rejects a tier ending at 0 km or below", () => {
    for (const upToKm of [0, -1]) {
      const result = deliverySettingsSchema.safeParse({
        ...baseSettings,
        tiers: [
          { upToKm, fee: 10 },
          { upToKm: 8, fee: 100 },
        ],
      });
      expect(result.success).toBe(false);
    }
  });

  it("still requires the last tier to cover the maximum radius", () => {
    const result = deliverySettingsSchema.safeParse({
      ...baseSettings,
      maxRadiusKm: 10,
    });
    expect(result.success).toBe(false);
  });

  it("accepts tiers added out of order as long as they are unique and cover the radius", () => {
    const result = deliverySettingsSchema.safeParse({
      ...baseSettings,
      tiers: [
        { upToKm: 8, fee: 100 },
        { upToKm: 2, fee: 30 },
        { upToKm: 5, fee: 60 },
      ],
    });
    expect(result.success).toBe(true);
  });
});

describe("delivery pricing helpers", () => {
  it("sorts tiers by distance without mutating the input", () => {
    const tiers = [
      { upToKm: 8, fee: 100 },
      { upToKm: 2, fee: 30 },
      { upToKm: 5, fee: 60 },
    ];
    expect(sortTiers(tiers).map((tier) => tier.upToKm)).toEqual([2, 5, 8]);
    expect(tiers[0]!.upToKm).toBe(8);
  });

  it("proposes the uncovered edge when the radius was raised", () => {
    expect(
      nextTierDistance(
        [
          { upToKm: 2, fee: 30 },
          { upToKm: 5, fee: 60 },
          { upToKm: 8, fee: 100 },
        ],
        10
      )
    ).toBe(10);
  });

  it("proposes the radius when no tiers exist yet", () => {
    expect(nextTierDistance([], 8)).toBe(8);
  });

  it("never proposes a duplicate distance", () => {
    const next = nextTierDistance(
      [
        { upToKm: 2, fee: 30 },
        { upToKm: 5, fee: 60 },
        { upToKm: 8, fee: 100 },
      ],
      8
    );
    expect(next).toBe(8.5);
  });

  it("returns null when 12 tiers already exist", () => {
    const tiers = Array.from({ length: 12 }, (_, index) => ({
      upToKm: (index + 1) * 0.5,
      fee: 10,
    }));
    expect(nextTierDistance(tiers, 8)).toBeNull();
  });

  it("finds the first duplicate tier distance", () => {
    expect(
      duplicateTierDistance([
        { upToKm: 2, fee: 30 },
        { upToKm: 2, fee: 40 },
      ])
    ).toBe(2);
    expect(
      duplicateTierDistance([
        { upToKm: 2, fee: 30 },
        { upToKm: 5, fee: 60 },
      ])
    ).toBeNull();
  });

  it("validates a good draft", () => {
    expect(validateDeliveryPricing(draft())).toBeNull();
    expect(
      validateDeliveryPricing(draft({ storeLat: 27.7, storeLng: 85.3 }))
    ).toBeNull();
  });

  it("explains each invalid pricing draft", () => {
    expect(validateDeliveryPricing(draft({ maxRadiusKm: 0 }))).toMatch(
      /Maximum radius/
    );
    expect(
      validateDeliveryPricing(draft({ maxRadiusKm: Number.NaN }))
    ).toMatch(/Maximum radius/);
    expect(
      validateDeliveryPricing(draft({ freeDeliveryAbove: 100.5 }))
    ).toMatch(/whole rupee/);
    expect(validateDeliveryPricing(draft({ tiers: [] }))).toMatch(
      /at least one/
    );
    expect(
      validateDeliveryPricing(
        draft({
          tiers: [
            { upToKm: 0, fee: 30 },
            { upToKm: 8, fee: 100 },
          ],
        })
      )
    ).toMatch(/greater than 0/);
    expect(
      validateDeliveryPricing(
        draft({
          tiers: [
            { upToKm: 5, fee: 30.5 },
            { upToKm: 8, fee: 100 },
          ],
        })
      )
    ).toMatch(/whole rupee/);
    expect(
      validateDeliveryPricing(
        draft({
          tiers: [
            { upToKm: 5, fee: 30 },
            { upToKm: 5, fee: 60 },
            { upToKm: 8, fee: 100 },
          ],
        })
      )
    ).toMatch(/different distance/);
    expect(validateDeliveryPricing(draft({ maxRadiusKm: 10 }))).toMatch(
      /must cover the maximum radius/
    );
    expect(validateDeliveryPricing(draft({ storeLat: 27.7 }))).toMatch(
      /both latitude and longitude/
    );
    expect(
      validateDeliveryPricing(draft({ storeLat: 91, storeLng: 85.3 }))
    ).toMatch(/Latitude/);
    expect(
      validateDeliveryPricing(draft({ storeLat: 27.7, storeLng: 181 }))
    ).toMatch(/Longitude/);
  });
});
