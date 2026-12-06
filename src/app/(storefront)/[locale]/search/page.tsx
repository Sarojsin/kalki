import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ProductCard from "@/components/product/ProductCard";
import SearchForm from "@/components/search/SearchForm";
import { searchProducts } from "@/lib/catalog";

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

  const [t, common, products] = await Promise.all([
    getTranslations("search"),
    getTranslations("common"),
    query.length >= 2 ? searchProducts(query) : Promise.resolve([]),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="mb-4 text-2xl font-bold text-gray-900">{t("title")}</h1>

      <div className="mb-6 max-w-2xl">
        <SearchForm initialQuery={query} />
      </div>

      {query.length === 0 && (
        <p className="text-sm text-gray-500">{t("placeholder")}</p>
      )}

      {query.length > 0 && query.length < 2 && (
        <p className="text-sm text-amber-700">{t("tooShort")}</p>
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

      {query.length === 0 && (
        <p className="mt-2 text-xs text-gray-400">{common("products")}</p>
      )}
    </div>
  );
}
