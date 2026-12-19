/**
 * Public store configuration.
 *
 * Store coordinates, delivery tiers and payment availability are all public
 * information (they render on the storefront), so they can be served without
 * authentication. No secrets, no owner contact details.
 */

export interface StoreCoords {
  lat: number;
  lng: number;
}

/** The location baked into the deployment (env vars), or a safe fallback. */
export function getEnvStoreCoords(): StoreCoords {
  const lat = Number(process.env.STORE_LAT);
  const lng = Number(process.env.STORE_LNG);

  // Kathmandu city centre fallback so a missing env var never crashes a page.
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat === 0 || lng === 0) {
    return { lat: 27.7172, lng: 85.324 };
  }

  return { lat, lng };
}

function isValidCoords(
  lat: number | null | undefined,
  lng: number | null | undefined
): boolean {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}

/**
 * Which coordinates the shop uses - the single rule for every distance
 * calculation (checker, cart, checkout, order validation, SEO):
 *
 *  1. Coordinates saved in Settings (the admin panel) win.
 *  2. Otherwise the deployment's STORE_LAT / STORE_LNG env vars.
 *  3. Otherwise a Kathmandu centre fallback.
 *
 * Saved settings win so the owner can move the radius centre without a
 * redeploy; env vars remain the seed for a fresh database.
 */
export function resolveStoreCoords(
  savedLat: number | null | undefined,
  savedLng: number | null | undefined,
  env: StoreCoords = getEnvStoreCoords()
): StoreCoords {
  if (isValidCoords(savedLat, savedLng)) {
    return { lat: savedLat!, lng: savedLng! };
  }
  return env;
}

export function isTelegramConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);
}
