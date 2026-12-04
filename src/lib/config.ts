/**
 * Public store configuration.
 *
 * Store coordinates, delivery tiers and payment availability are all public
 * information (they render on the storefront), so they can be served without
 * authentication. No secrets, no owner contact details.
 */
export function getStoreCoords(): { lat: number; lng: number } {
  const lat = Number(process.env.STORE_LAT);
  const lng = Number(process.env.STORE_LNG);

  // Kathmandu city centre fallback so a missing env var never crashes a page.
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat === 0 || lng === 0) {
    return { lat: 27.7172, lng: 85.324 };
  }

  return { lat, lng };
}

export function isTelegramConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);
}
