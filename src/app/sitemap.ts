import type { MetadataRoute } from "next";
import { getActiveCategories, getLatestProducts } from "@/lib/catalog";
import { LOCALES, languageAlternates, localePath, SITE_URL } from "@/lib/seo";
import { LOCAL_AREAS } from "@/lib/localAreas";

// Rendered per request on purpose. Prerendering at build time would run the
// catalogue queries inside the Docker builder, where there is no database, and
// bake a sitemap containing only the static pages until the next revalidation.
// An empty sitemap is worse than a slow one, and crawlers ask for it rarely.
export const dynamic = "force-dynamic";

const STATIC_PATHS = [
  "",
  "/search",
  "/about",
  "/delivery",
  "/faq",
  "/contact",
  "/policies",
];

function entriesFor(
  path: string,
  lastModified: Date
): MetadataRoute.Sitemap {
  // hreflang keys (en-NP / ne-NP) must match the ones the pages emit, or Google
  // treats the sitemap alternates and the on-page tags as two different sets.
  const languages = Object.fromEntries(
    Object.entries(languageAlternates(path)).map(([key, value]) => [
      key,
      `${SITE_URL}${value}`,
    ])
  );

  return LOCALES.map((locale) => ({
    url: `${SITE_URL}${localePath(locale, path)}`,
    lastModified,
    changeFrequency: path === "" ? "daily" : "weekly",
    priority: path === "" ? 1 : 0.6,
    alternates: { languages },
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([
    getLatestProducts(1000),
    getActiveCategories(),
  ]);

  const now = new Date();
  return [
    ...STATIC_PATHS.flatMap((path) => entriesFor(path, now)),
    ...LOCAL_AREAS.flatMap((area) =>
      entriesFor(`/grocery-delivery/${area.slug}`, now)
    ),
    ...categories.flatMap((category) =>
      entriesFor(`/category/${category.slug}`, now)
    ),
    ...products.flatMap((product) =>
      entriesFor(`/product/${product.slug || product._id}`, now)
    ),
  ];
}
