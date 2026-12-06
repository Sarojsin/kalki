import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ProductCard from "@/components/product/ProductCard";
import JsonLd from "@/components/seo/JsonLd";
import {
  getCategoryBySlug,
  getProductsByCategory,
} from "@/lib/catalog";
import { breadcrumbJsonLd, localePath, pageAlternates } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) return {};

  return {
    title:
      locale === "ne" && category.name_ne
        ? category.name_ne
        : category.name_en,
    alternates: pageAlternates(locale, `/category/${category.slug}`),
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
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Kalki Store", path: localePath(locale) },
          { name, path: localePath(locale, `/category/${category.slug}`) },
        ])}
      />
      <h1 className="mb-6 text-2xl font-bold text-gray-900">{name}</h1>

      {products.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
          {t("empty")}
        </p>
      )}

      <p className="mt-6 text-xs text-gray-400">{common("products")}</p>
    </div>
  );
}
