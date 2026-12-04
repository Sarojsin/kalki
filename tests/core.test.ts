import { describe, expect, it } from "vitest";
import {
  generateOrderToken,
  hashOrderToken,
  hashesMatch,
} from "@/lib/orderToken";
import { kathmanduYear } from "@/lib/orderNumber";
import { canTransition } from "@/lib/orders";

describe("order tokens", () => {
  it("generates a 256-bit token and a matching hash", () => {
    const { token, hash } = generateOrderToken();
    expect(token.length).toBeGreaterThanOrEqual(43);
    expect(hash).toHaveLength(64);
    expect(hashOrderToken(token)).toBe(hash);
  });

  it("generates a different token every time", () => {
    const a = generateOrderToken();
    const b = generateOrderToken();
    expect(a.token).not.toBe(b.token);
    expect(a.hash).not.toBe(b.hash);
  });

  it("matches hashes in constant time", () => {
    const { hash } = generateOrderToken();
    expect(hashesMatch(hash, hash)).toBe(true);
    expect(hashesMatch(hash, "0".repeat(64))).toBe(false);
    expect(hashesMatch(hash, hash.slice(0, 32))).toBe(false);
  });
});

describe("kathmanduYear", () => {
  it("uses Nepal time, not UTC", () => {
    // 2025-12-31T19:00Z is 2026-01-01 00:45 in Kathmandu.
    expect(kathmanduYear(new Date("2025-12-31T19:00:00Z"))).toBe("2026");
    // 2025-12-31T17:00Z is still 2025 in Kathmandu (22:45).
    expect(kathmanduYear(new Date("2025-12-31T17:00:00Z"))).toBe("2025");
  });
});

describe("order status transitions", () => {
  it("allows the happy path", () => {
    expect(canTransition("new", "confirmed")).toBe(true);
    expect(canTransition("confirmed", "out_for_delivery")).toBe(true);
    expect(canTransition("out_for_delivery", "delivered")).toBe(true);
  });

  it("allows cancellation before delivery", () => {
    expect(canTransition("new", "cancelled")).toBe(true);
    expect(canTransition("confirmed", "cancelled")).toBe(true);
    expect(canTransition("out_for_delivery", "cancelled")).toBe(true);
  });

  it("rejects illegal jumps and terminal transitions", () => {
    expect(canTransition("new", "delivered")).toBe(false);
    expect(canTransition("delivered", "cancelled")).toBe(false);
    expect(canTransition("cancelled", "confirmed")).toBe(false);
  });
});
