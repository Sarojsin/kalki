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
