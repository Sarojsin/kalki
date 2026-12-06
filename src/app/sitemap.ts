import type { MetadataRoute } from "next";
import { getActiveCategories, getLatestProducts } from "@/lib/catalog";
import { LOCALES, localePath, SITE_URL } from "@/lib/seo";

export const revalidate = 3600;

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
  const languages: Record<string, string> = {};
  for (const locale of LOCALES) {
    languages[locale] = `${SITE_URL}${localePath(locale, path)}`;
  }
  languages["x-default"] = `${SITE_URL}${path || "/"}`;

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
    ...categories.flatMap((category) =>
      entriesFor(`/category/${category.slug}`, now)
    ),
    ...products.flatMap((product) =>
      entriesFor(`/product/${product._id}`, now)
    ),
  ];
}
