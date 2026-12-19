import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ProductCollection from "@/components/product/ProductCollection";
import CatalogViewToggle from "@/components/product/CatalogViewToggle";
import JsonLd from "@/components/seo/JsonLd";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import {
  getCategoryBySlug,
  getProductsByCategory,
} from "@/lib/catalog";
import {
  breadcrumbJsonLd,
  categorySeo,
  localePath,
  openGraphFor,
  pageAlternates,
  twitterFor,
} from "@/lib/seo";
import { getRadiusKm } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) return {};

  const seo = categorySeo(category, locale, await getRadiusKm());

  return {
    title: seo.title,
    description: seo.description,
    alternates: pageAlternates(locale, `/category/${category.slug}`),
    openGraph: openGraphFor({
      ...seo,
      locale,
      path: `/category/${category.slug}`,
      image: category.imageUrl || undefined,
    }),
    twitter: twitterFor({
      ...seo,
      image: category.imageUrl || undefined,
    }),
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  const [products, t, common] = await Promise.all([
    getProductsByCategory(category._id),
    getTranslations("category"),
    getTranslations("common"),
  ]);

  const name =
    locale === "ne" && category.name_ne ? category.name_ne : category.name_en;

  return (
    <div className="mx-auto max-w-[1188px] px-4 py-8 sm:px-8 md:px-12">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Kalki Store", path: localePath(locale) },
          { name, path: localePath(locale, `/category/${category.slug}`) },
        ])}
      />
      <Breadcrumbs
        items={[
          { name: "Kalki Store", href: localePath(locale) },
          { name },
        ]}
      />
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="min-w-0 text-2xl font-bold text-gray-900">{name}</h1>
        <CatalogViewToggle />
      </div>

      {products.length > 0 ? (
        <ProductCollection products={products} categorySlug={category.slug} />
      ) : (
        <p className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
          {t("empty")}
        </p>
      )}

      <p className="mt-6 text-xs text-gray-500">{common("products")}</p>
    </div>
  );
}
