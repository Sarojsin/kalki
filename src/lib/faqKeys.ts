/**
 * FAQ entries, in the order they are shown.
 *
 * The home page shows the first five as a teaser and the FAQ page shows all of
 * them, so the order lives here instead of being implied by JSON key order -
 * adding a question in the middle of the file used to silently change which
 * answers appeared on the home page.
 */
export const FAQ_KEYS = [
  "deliveryArea",
  "deliveryFee",
  "payment",
  "qrPayment",
  "lpg",
  "orderTracking",
  "essentials",
  "storeHours",
  "cancelOrder",
] as const;
