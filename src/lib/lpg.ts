/**
 * LPG refill detection.
 *
 * Gas is sold as a cylinder exchange: the customer hands back an empty cylinder
 * when the refill arrives. That promise is only honest if the card, product page
 * and cart say so, so every surface needs the same answer to "is this gas?".
 *
 * The category slug is authoritative when the caller knows it (category pages and
 * home shelves do). Featured products, search results and cart rows only carry a
 * name, so the name match is the fallback - it covers the current catalogue
 * ("Nepal Gas", "Sai Baba Gas", "ग्यास") without another database read.
 */
export interface LpgCandidate {
  name_en?: string;
  name_ne?: string;
  categorySlug?: string;
}

const LPG_NAME = /\b(?:lpg|gas)\b|ग्यास/i;

export function isLpgProduct(product: LpgCandidate): boolean {
  if (product.categorySlug) return product.categorySlug === "gas";
  return LPG_NAME.test(
    `${product.name_en ?? ""} ${product.name_ne ?? ""}`.trim()
  );
}
