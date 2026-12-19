import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import CategoryChips from "@/components/category/CategoryChips";
import ProductCard from "@/components/product/ProductCard";
import SearchForm from "@/components/search/SearchForm";
import {
  getActiveCategories,
  getLatestProducts,
  searchProducts,
} from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "search" });
  return { title: t("title"), robots: { index: false, follow: true } };
}

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const { q } = await searchParams;
  const query = (q ?? "").trim();
  const browsing = query.length === 0;

  const [t, common, home] = await Promise.all([
    getTranslations("search"),
    getTranslations("common"),
    getTranslations("home"),
  ]);

  const categories = browsing ? await getActiveCategories() : [];

  const products = browsing
    ? await getLatestProducts(20)
    : query.length >= 2
      ? await searchProducts(query)
      : [];

  return (
    <div className="mx-auto max-w-[1188px] px-4 py-8 sm:px-8 md:px-12">
      <h1 className="mb-4 text-2xl font-bold text-gray-900">{t("title")}</h1>

      <div className="mb-6 max-w-2xl">
        <SearchForm initialQuery={query} />
      </div>

      {query.length > 0 && query.length < 2 && (
        <p className="text-sm text-amber-700">{t("tooShort")}</p>
      )}

      {browsing && (
        <>
          {categories.length > 0 && (
            <section className="mb-8">
              <h2 className="mb-3 text-lg font-bold text-gray-900">
                {home("browseCategories")}
              </h2>
              <CategoryChips categories={categories} locale={locale} />
            </section>
          )}

          <section>
            <h2 className="mb-3 text-lg font-bold text-gray-900">
              {common("products")}
            </h2>
            {products.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
                {common("noProducts")}
              </p>
            )}
          </section>
        </>
      )}

      {query.length >= 2 && (
        <>
          <p className="mb-4 text-sm text-gray-600">
            {t("resultsFor", { query })}
          </p>

          {products.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
              {t("noResults")}
            </p>
          )}
        </>
      )}
    </div>
  );
}
