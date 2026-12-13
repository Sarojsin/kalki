import { ObjectId } from "mongodb";

/**
 * Turn a product name and unit into a URL slug.
 *
 * The name is the part people search for; the unit keeps pack sizes apart
 * ("kacho-badam-100-g" vs "kacho-badam-1-kg"). Non-Latin characters are dropped
 * because the catalogue's English name is the searchable one - a slug made of
 * percent-encoded Devanagari is worse for both users and crawlers.
 */
export function slugifyProduct(name: string, unit = ""): string {
  const slug = `${name} ${unit}`
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 80)
    .replace(/-+$/, "");

  return slug || "product";
}

/** First free variant of a slug: base, base-2, base-3 ... */
export async function uniqueProductSlug(
  base: string,
  exists: (candidate: string) => Promise<boolean>
): Promise<string> {
  for (let attempt = 1; attempt < 500; attempt += 1) {
    const candidate = attempt === 1 ? base : `${base}-${attempt}`;
    if (!(await exists(candidate))) return candidate;
  }
  // Far beyond any realistic catalogue; the id keeps it unique regardless.
  return `${base}-${new ObjectId().toHexString().slice(-6)}`;
}
