import { describe, expect, it } from "vitest";
import { calculateDelivery, haversineKm, roundKm } from "@/lib/distance";

const settings = {
  maxRadiusKm: 8,
  tiers: [
    { upToKm: 2, fee: 30 },
    { upToKm: 5, fee: 60 },
    { upToKm: 8, fee: 100 },
  ],
  freeDeliveryAbove: 1500,
};

const storeLat = 27.7172;
const storeLng = 85.324;

// ~1.1 km north of the store
const nearLat = 27.7272;
const nearLng = 85.324;

describe("haversineKm", () => {
  it("returns 0 for the same point", () => {
    expect(haversineKm(storeLat, storeLng, storeLat, storeLng)).toBe(0);
  });

  it("is symmetric", () => {
    const a = haversineKm(storeLat, storeLng, nearLat, nearLng);
    const b = haversineKm(nearLat, nearLng, storeLat, storeLng);
    expect(a).toBeCloseTo(b, 10);
  });
});

describe("calculateDelivery", () => {
  it("charges the first tier within 2 km", () => {
    const result = calculateDelivery(
      nearLat,
      nearLng,
      500,
      settings,
      storeLat,
      storeLng
    );
    expect(result.withinRadius).toBe(true);
    expect(result.deliveryFee).toBe(30);
    expect(result.total).toBe(530);
  });

  it("applies the free-delivery threshold to itemsTotal, not total", () => {
    const result = calculateDelivery(
      nearLat,
      nearLng,
      1500,
      settings,
      storeLat,
      storeLng
    );
    expect(result.freeDelivery).toBe(true);
    expect(result.deliveryFee).toBe(0);
    expect(result.total).toBe(1500);
  });

  it("does not grant free delivery just below the threshold", () => {
    const result = calculateDelivery(
      nearLat,
      nearLng,
      1499,
      settings,
      storeLat,
      storeLng
    );
    expect(result.freeDelivery).toBe(false);
    expect(result.deliveryFee).toBe(30);
  });

  it("rejects locations outside the radius", () => {
    const result = calculateDelivery(
      storeLat + 1,
      storeLng,
      500,
      settings,
      storeLat,
      storeLng
    );
    expect(result.withinRadius).toBe(false);
    expect(result.deliveryFee).toBe(0);
    expect(result.error).toContain("Outside delivery area");
  });

  it("sorts unsorted tiers defensively", () => {
    const unsorted = {
      ...settings,
      tiers: [
        { upToKm: 8, fee: 100 },
        { upToKm: 2, fee: 30 },
        { upToKm: 5, fee: 60 },
      ],
    };
    const result = calculateDelivery(
      nearLat,
      nearLng,
      500,
      unsorted,
      storeLat,
      storeLng
    );
    expect(result.deliveryFee).toBe(30);
  });

  it("disables free delivery when the threshold is null", () => {
    const result = calculateDelivery(
      nearLat,
      nearLng,
      5000,
      { ...settings, freeDeliveryAbove: null },
      storeLat,
      storeLng
    );
    expect(result.freeDelivery).toBe(false);
    expect(result.deliveryFee).toBe(30);
  });

  it("rounds the stored distance to 2 decimals", () => {
    const result = calculateDelivery(
      nearLat,
      nearLng,
      500,
      settings,
      storeLat,
      storeLng
    );
    expect(result.distanceKm).toBe(roundKm(result.distanceKm));
  });
});
