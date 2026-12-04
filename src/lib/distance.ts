export interface DeliveryTier {
  upToKm: number;
  fee: number;
}

export interface DeliverySettings {
  maxRadiusKm: number;
  tiers: DeliveryTier[];
  freeDeliveryAbove: number | null;
}

export interface DistanceResult {
  distanceKm: number;
  deliveryFee: number;
  freeDelivery: boolean;
  withinRadius: boolean;
  total: number;
  error?: string;
}

const EARTH_RADIUS_KM = 6371;

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/** Rounds to 2 decimals so stored distances are stable and comparable. */
export function roundKm(km: number): number {
  return Math.round(km * 100) / 100;
}

function tierFor(
  distanceKm: number,
  tiers: DeliveryTier[]
): number {
  if (tiers.length === 0) return 0;
  const sorted = [...tiers].sort((a, b) => a.upToKm - b.upToKm);
  const match = sorted.find((tier) => distanceKm <= tier.upToKm);
  return match ? match.fee : sorted[sorted.length - 1]!.fee;
}

/**
 * Straight-line delivery calculation.
 *
 * Rules:
 *  - Distance beyond `maxRadiusKm` is rejected.
 *  - Free delivery compares `itemsTotal` (never `total`).
 *  - Tier boundaries are inclusive (`distanceKm <= upToKm`).
 *  - Tiers are sorted defensively; the last tier covers the remaining radius.
 */
export function calculateDelivery(
  customerLat: number,
  customerLng: number,
  itemsTotal: number,
  settings: DeliverySettings,
  storeLat: number,
  storeLng: number
): DistanceResult {
  const rawDistance = haversineKm(storeLat, storeLng, customerLat, customerLng);
  const distanceKm = roundKm(rawDistance);

  if (!Number.isFinite(distanceKm)) {
    return {
      distanceKm: 0,
      deliveryFee: 0,
      freeDelivery: false,
      withinRadius: false,
      total: itemsTotal,
      error: "Invalid delivery coordinates",
    };
  }

  if (distanceKm > settings.maxRadiusKm) {
    return {
      distanceKm,
      deliveryFee: 0,
      freeDelivery: false,
      withinRadius: false,
      total: itemsTotal,
      error: `Outside delivery area (${distanceKm.toFixed(
        1
      )} km, max ${settings.maxRadiusKm} km)`,
    };
  }

  const freeDelivery =
    settings.freeDeliveryAbove !== null &&
    itemsTotal >= settings.freeDeliveryAbove;

  const deliveryFee = freeDelivery ? 0 : tierFor(distanceKm, settings.tiers);

  return {
    distanceKm,
    deliveryFee,
    freeDelivery,
    withinRadius: true,
    total: itemsTotal + deliveryFee,
  };
}

export function formatDistanceKm(km: number): string {
  return km.toFixed(1);
}

export function formatNPR(amount: number): string {
  return `Rs ${new Intl.NumberFormat("en-IN").format(Math.round(amount))}`;
}
