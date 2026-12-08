import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { ArrowRight, Search } from "lucide-react";
import ProductCard from "@/components/product/ProductCard";
import JsonLd from "@/components/seo/JsonLd";
import {
  getActiveCategories,
  getActivePromotions,
  getFeaturedProducts,
  getLatestProducts,
} from "@/lib/catalog";
import { localBusinessJsonLd, pageAlternates, websiteJsonLd } from "@/lib/seo";
import {
  DEFAULT_DELIVERY_SETTINGS,
  getDeliverySettings,
} from "@/lib/settings";
import type { DeliverySettingsInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: pageAlternates(locale) };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [t, common, promotions, categories, featured] = await Promise.all([
    getTranslations("home"),
    getTranslations("common"),
    getActivePromotions(),
    getActiveCategories(),
    getFeaturedProducts(8),
  ]);

  const products = featured.length > 0 ? featured : await getLatestProducts(8);

  let delivery: DeliverySettingsInput = DEFAULT_DELIVERY_SETTINGS;
  try {
    delivery = await getDeliverySettings();
  } catch {
    // Keep defaults when the database is unreachable.
  }

  return (
    <div className="bg-gray-50">
      <JsonLd data={websiteJsonLd()} />
      <JsonLd data={localBusinessJsonLd(delivery.storeHours)} />

      {/* Hero */}
      <section className="relative overflow-hidden bg-emerald-700 text-white">
        <Image
          src="/images/brand/banner.jpeg"
          alt=""
          fill
          priority
          className="object-cover"
        />
        <div className="absolute inset-0 bg-emerald-950/60" />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <h1 className="max-w-2xl text-3xl font-bold leading-tight sm:text-4xl">
            {t("heroTitle")}
          </h1>
          <p className="mt-3 max-w-xl text-sm text-emerald-50 sm:text-base">
            {t("heroSubtitle")}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/search"
              className="flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              <Search className="h-4 w-4" />
              {t("shopNow")}
            </Link>
            {categories.length > 0 && (
              <Link
                href="#categories"
                className="flex items-center gap-2 rounded-lg border border-white/40 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                {t("browseCategories")}
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
        {/* Promotions */}
        {promotions.length > 0 && (
          <section>
            <h2 className="mb-4 text-lg font-bold text-gray-900">
              {t("promotions")}
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {promotions.map((promotion) => {
                const caption =
                  locale === "ne" && promotion.caption_ne
                    ? promotion.caption_ne
                    : promotion.caption_en;

                return (
                  <div
                    key={promotion._id}
                    className="relative overflow-hidden rounded-xl bg-gray-900"
                  >
                    {promotion.mediaType === "video" ? (
                      <video
                        className="h-44 w-full object-cover"
                        src={promotion.mediaUrl}
                        poster={promotion.posterUrl || undefined}
                        autoPlay
                        muted
                        loop
                        playsInline
                      />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={promotion.mediaUrl}
                        alt={caption}
                        className="h-44 w-full object-cover"
                        loading="lazy"
                      />
                    )}
                    {caption && (
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3">
                        <p className="text-sm font-semibold text-white">
                          {caption}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Categories */}
        {categories.length > 0 && (
          <section id="categories">
            <h2 className="mb-4 text-lg font-bold text-gray-900">
              {t("browseCategories")}
            </h2>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {categories.map((category) => {
                const name =
                  locale === "ne" && category.name_ne
                    ? category.name_ne
                    : category.name_en;
                return (
                  <Link
                    key={category._id}
                    href={`/category/${category.slug}`}
                    className="group flex flex-col items-center gap-2 rounded-xl border border-gray-200 bg-white p-3 text-center hover:border-emerald-300 hover:shadow-sm"
                  >
                    <div className="h-14 w-14 overflow-hidden rounded-full bg-gray-100">
                      {category.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={category.imageUrl}
                          alt={name}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-lg font-bold text-emerald-600">
                          {name.charAt(0)}
                        </div>
                      )}
                    </div>
                    <span className="line-clamp-2 text-xs font-medium text-gray-700 group-hover:text-emerald-700">
                      {name}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Products */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900">
              {featured.length > 0 ? t("featuredProducts") : common("products")}
            </h2>
            <Link
              href="/search"
              className="flex items-center gap-1 text-sm font-medium text-emerald-700 hover:text-emerald-800"
            >
              {common("viewAll")}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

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
      </div>
    </div>
  );
}
