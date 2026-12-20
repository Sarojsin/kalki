import type { DeliveryTier } from "./distance";

/**
 * Client-safe helpers for the Delivery pricing form in admin Settings.
 *
 * The server schema in `validation.ts` is still the authority; these mirror
 * the same rules so the owner sees the exact error next to the Save button
 * instead of a failed request with a banner far up the page.
 */

export interface DeliveryPricingDraft {
  maxRadiusKm: number;
  tiers: DeliveryTier[];
  freeDeliveryAbove: number | null;
  storeLat: number | null;
  storeLng: number | null;
}

export const MAX_DELIVERY_TIERS = 12;
export const MAX_RADIUS_KM = 100;
export const MIN_RADIUS_KM = 0.5;

/** Round to 2 decimals so 0.1 + 0.2 style float noise never counts as a duplicate. */
function kmKey(km: number): number {
  return Math.round(km * 100) / 100;
}

export function sortTiers(tiers: DeliveryTier[]): DeliveryTier[] {
  return [...tiers].sort((a, b) => a.upToKm - b.upToKm);
}

/**
 * Distance to prefill when the owner clicks "Add tier".
 *
 * Prefers the uncovered edge of the radius (so raising the radius and adding a
 * tier proposes the new edge), then the next half-kilometre step above the
 * largest tier, then any free half-kilometre step. Returns null when 12 tiers
 * already exist or every step is taken.
 */
export function nextTierDistance(
  tiers: DeliveryTier[],
  maxRadiusKm: number
): number | null {
  if (tiers.length >= MAX_DELIVERY_TIERS) return null;

  const used = new Set<number>();
  let largest = 0;
  for (const tier of tiers) {
    if (Number.isFinite(tier.upToKm)) {
      used.add(kmKey(tier.upToKm));
      if (tier.upToKm > largest) largest = tier.upToKm;
    }
  }

  if (
    Number.isFinite(maxRadiusKm) &&
    maxRadiusKm >= MIN_RADIUS_KM &&
    maxRadiusKm <= MAX_RADIUS_KM &&
    maxRadiusKm > largest &&
    !used.has(kmKey(maxRadiusKm))
  ) {
    return kmKey(maxRadiusKm);
  }

  for (
    let km = Math.floor(largest * 2) / 2 + 0.5;
    km <= MAX_RADIUS_KM;
    km += 0.5
  ) {
    const rounded = kmKey(km);
    if (!used.has(rounded)) return rounded;
  }

  for (let km = MIN_RADIUS_KM; km <= MAX_RADIUS_KM; km += 0.5) {
    const rounded = kmKey(km);
    if (!used.has(rounded)) return rounded;
  }

  return null;
}

/** First duplicate tier distance, or null when all distances are unique. */
export function duplicateTierDistance(tiers: DeliveryTier[]): number | null {
  const seen = new Set<number>();
  for (const tier of tiers) {
    if (!Number.isFinite(tier.upToKm)) continue;
    const key = kmKey(tier.upToKm);
    if (seen.has(key)) return key;
    seen.add(key);
  }
  return null;
}

/**
 * Mirrors `deliverySettingsSchema` + the route's ordering so a bad draft is
 * caught before the request. Returns a human message, or null when valid.
 */
export function validateDeliveryPricing(
  draft: DeliveryPricingDraft
): string | null {
  const { maxRadiusKm, tiers, freeDeliveryAbove, storeLat, storeLng } = draft;

  if (
    !Number.isFinite(maxRadiusKm) ||
    maxRadiusKm < MIN_RADIUS_KM ||
    maxRadiusKm > MAX_RADIUS_KM
  ) {
    return "Maximum radius must be between 0.5 and 100 km";
  }

  if (
    freeDeliveryAbove !== null &&
    (!Number.isFinite(freeDeliveryAbove) ||
      !Number.isInteger(freeDeliveryAbove) ||
      freeDeliveryAbove < 0 ||
      freeDeliveryAbove > 1_000_000)
  ) {
    return "Free delivery threshold must be a whole rupee amount (0 or more)";
  }

  if (tiers.length === 0) return "Add at least one distance tier";
  if (tiers.length > MAX_DELIVERY_TIERS) {
    return `Use at most ${MAX_DELIVERY_TIERS} distance tiers`;
  }

  for (const tier of tiers) {
    if (
      !Number.isFinite(tier.upToKm) ||
      tier.upToKm <= 0 ||
      tier.upToKm > MAX_RADIUS_KM
    ) {
      return "Every tier distance must be greater than 0 and at most 100 km";
    }
    if (
      !Number.isFinite(tier.fee) ||
      !Number.isInteger(tier.fee) ||
      tier.fee < 0 ||
      tier.fee > 10_000
    ) {
      return "Every tier fee must be a whole rupee amount (0 or more)";
    }
  }

  const duplicate = duplicateTierDistance(tiers);
  if (duplicate !== null) {
    return `Two tiers both end at ${duplicate} km - give each tier a different distance`;
  }

  const sorted = sortTiers(tiers);
  const last = sorted[sorted.length - 1]!;
  if (last.upToKm < maxRadiusKm) {
    return `The last tier (${last.upToKm} km) must cover the maximum radius (${maxRadiusKm} km)`;
  }

  const hasLat = storeLat !== null && storeLat !== undefined;
  const hasLng = storeLng !== null && storeLng !== undefined;
  if (hasLat !== hasLng) {
    return "Set both latitude and longitude, or clear both";
  }
  if (hasLat && (!Number.isFinite(storeLat) || storeLat! < -90 || storeLat! > 90)) {
    return "Latitude must be between -90 and 90";
  }
  if (hasLng && (!Number.isFinite(storeLng) || storeLng! < -180 || storeLng! > 180)) {
    return "Longitude must be between -180 and 180";
  }

  return null;
}
