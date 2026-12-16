/**
 * Direct chat links to the shop owner. Nothing here goes through the app's
 * backend - the links simply open the customer's WhatsApp or Telegram with the
 * owner's number/handle, so the conversation happens between the two of them.
 */

/** `+977 98...` -> https://wa.me/97798... ; null when no number is set. */
export function whatsappHref(number?: string | null): string | null {
  const digits = String(number || "").replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : null;
}

/**
 * Normalises a shop WhatsApp number to the digits-only form wa.me expects.
 *
 * Accepts what the admin actually types ("9820243416", "+977 9820243416",
 * "977-9820-243416") and returns null for anything it cannot be sure about.
 * Guessing would send a customer's order to a stranger, so an unrecognised
 * number is treated as "not configured" rather than silently repaired.
 */
export function normalizeWhatsAppNumber(number?: string | null): string | null {
  const digits = String(number ?? "").replace(/\D/g, "");
  if (/^9[6-9]\d{8}$/.test(digits)) return `977${digits}`; // local Nepali mobile
  if (/^9779[6-9]\d{8}$/.test(digits)) return digits; // already international
  return null;
}

/** Click-to-chat URL with a prefilled message; null when the number is invalid. */
export function whatsappOrderHref(
  number: string | null | undefined,
  message: string
): string | null {
  const normalized = normalizeWhatsAppNumber(number);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

/**
 * Accepts "@kalki_store", "kalki_store" or a full t.me link and returns the
 * canonical https://t.me/<handle>; null when no handle is set.
 */
export function telegramHref(handle?: string | null): string | null {
  const clean = String(handle || "")
    .trim()
    .replace(/^https?:\/\/(t\.me|telegram\.me)\//i, "")
    .replace(/^@/, "")
    .replace(/\s+/g, "");
  return clean ? `https://t.me/${clean}` : null;
}
