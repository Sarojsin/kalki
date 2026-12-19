/**
 * Image URL helpers.
 *
 * Catalogue images come from two places: files in `public/images/products/` and
 * Cloudinary. Both are stored full-size (some local PNGs are over 500 KB), which
 * is far too heavy to send to a phone. `imageSrc` routes each kind through the
 * cheapest resizer available:
 *
 *   - local files go through Next's own optimiser, which re-encodes to WebP
 *     (a 154 KB product PNG becomes a 12 KB WebP at card size);
 *   - Cloudinary URLs get an `f_auto,q_auto,c_limit,w_N` transform inserted
 *     before the version segment (48 KB becomes 7 KB).
 *
 * Anything we do not recognise is returned untouched so a future image host
 * still renders, just unoptimised.
 */

/** Widths Next's image optimiser accepts; other values are rejected with a 400. */
const NEXT_WIDTHS = [96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920, 2048];

/** Card tiles render at most ~200 CSS px wide, so 2x is covered by 384. */
export const THUMB_WIDTH = 384;
/** Product detail hero: full content width on a phone, 3x density. */
export const DETAIL_WIDTH = 750;

function snapWidth(width: number): number {
  return NEXT_WIDTHS.find((candidate) => candidate >= width) ?? NEXT_WIDTHS[NEXT_WIDTHS.length - 1];
}

/** Requests the optimiser only for optimisable raster files. */
const OPTIMISABLE = /\.(png|jpe?g|webp|avif)(\?.*)?$/i;

export function imageSrc(url: string | undefined | null, width = THUMB_WIDTH): string {
  if (!url) return "";
  const value = url.trim();
  if (!value) return "";

  if (value.startsWith("/")) {
    if (!OPTIMISABLE.test(value)) return value;
    return `/_next/image?url=${encodeURIComponent(value)}&w=${snapWidth(width)}&q=75`;
  }

  if (value.includes("res.cloudinary.com") && value.includes("/upload/")) {
    // Video assets live under /video/upload/ and reject image transforms.
    if (value.includes("/video/upload/")) return value;
    // Already transformed URLs are left alone so admin-configured crops survive.
    const afterUpload = value.split("/upload/")[1]?.split("/")[0] ?? "";
    if (/(^|,)(w_|h_|c_|f_|q_|dpr_)/.test(afterUpload)) return value;
    return value.replace(
      "/upload/",
      `/upload/f_auto,q_auto,c_limit,w_${snapWidth(width)}/`
    );
  }

  return value;
}
