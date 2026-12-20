import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import CategoryChips from "@/components/category/CategoryChips";
import { ArrowRight, Search } from "lucide-react";
import ProductCollection from "@/components/product/ProductCollection";
import CategoryShelf from "@/components/product/CategoryShelf";
import CatalogViewToggle from "@/components/product/CatalogViewToggle";
import SaleSection from "@/components/sale/SaleSection";
import JsonLd from "@/components/seo/JsonLd";
import FaqSection, { type FaqItem } from "@/components/seo/FaqSection";
import { LOCAL_AREAS } from "@/lib/localAreas";
import { imageSrc } from "@/lib/images";
import {
  getActiveCategories,
  getActivePromotions,
  getActiveSaleProducts,
  getFeaturedProducts,
  getLatestProducts,
  getProductsByCategoryPage,
} from "@/lib/catalog";
import { absoluteUrl, homeSeo, localePath, localBusinessJsonLd, openGraphFor, pageAlternates, twitterFor, websiteJsonLd } from "@/lib/seo";
import { nowMs } from "@/lib/sale";
import {
  DEFAULT_DELIVERY_SETTINGS,
  DEFAULT_STORE_PROFILE,
  getDeliverySettings,
  getRadiusKm,
  getStoreCoords,
  getStoreProfile,
} from "@/lib/settings";
import type {
  DeliverySettingsInput,
  StoreProfileInput,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const seo = homeSeo(locale, await getRadiusKm());
  return {
    title: seo.title,
    description: seo.description,
    alternates: pageAlternates(locale),
    openGraph: openGraphFor({ ...seo, locale }),
    twitter: twitterFor(seo),
  };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Delivery settings are read first: the hero claim, the FAQ answers and the
  // checker all quote the live radius instead of a hard-coded "Kathmandu wide".
  let delivery: DeliverySettingsInput = DEFAULT_DELIVERY_SETTINGS;
  try {
    delivery = await getDeliverySettings();
  } catch {
    // Keep defaults when the database is unreachable.
  }
  const radiusKm = delivery.maxRadiusKm;

  const [t, common, promotions, saleProducts, categories, featured, faqT, localT] =
    await Promise.all([
      getTranslations("home"),
      getTranslations("common"),
      getActivePromotions(),
      getActiveSaleProducts(10),
      getActiveCategories(),
      getFeaturedProducts(8),
      getTranslations("faq"),
      getTranslations("local"),
    ]);
  // One clock for the sale countdowns, so SSR and hydration agree.
  const serverNow = nowMs();

  // The answers stay in the HTML even though the section is collapsed, so they
  // are readable by search engines and by users without JavaScript. The home
  // teaser leads with the questions household customers actually search for:
  // delivery area, fee, LPG gas, gas/rice/dal and payment.
  const HOME_FAQ_KEYS = [
    "deliveryArea",
    "deliveryFee",
    "lpg",
    "essentials",
    "payment",
  ] as const;
  const faqItems: FaqItem[] = HOME_FAQ_KEYS.map((key) => ({
    q: faqT(`items.${key}.q`),
    a: faqT(`items.${key}.a`, { radius: radiusKm }),
  }));

  const products = featured.length > 0 ? featured : await getLatestProducts(8);

  // First window of every category shelf. Five fills exactly one row of the
  // five-column desktop grid; a phone shows only the first three of them, so
  // the extra two cost almost nothing above the fold.
  const categoryRails = await Promise.all(
    categories.map(async (category) => {
      const window = await getProductsByCategoryPage(category._id, { limit: 5 });
      return { category, products: window.products, total: window.total };
    })
  );

  let profile: StoreProfileInput = DEFAULT_STORE_PROFILE;
  try {
    profile = await getStoreProfile();
  } catch {
    // Keep defaults when the database is unreachable.
  }

  // High-intent household shelves, in the order a weekly shop usually starts.
  const KEY_CATEGORY_SLUGS = [
    "gas",
    "rice",
    "grocery",
    "oil-ghee",
    "household-cleaning",
    "spices-masala",
    "personal-care",
    "snacks",
  ];
  const keyCategories = KEY_CATEGORY_SLUGS.map((slug) =>
    categories.find((category) => category.slug === slug)
  ).filter((category): category is (typeof categories)[number] => Boolean(category));

  return (
    <div className="bg-emerald-50">
      <JsonLd data={websiteJsonLd()} />
      <JsonLd
        data={localBusinessJsonLd(delivery.storeHours, {
          phone: profile.phone,
          email: profile.email,
          address: profile.address,
          mapsUrl: profile.googleMapsUrl,
          facebookUrl: profile.facebookUrl,
          instagramUrl: profile.instagramUrl,
        }, await getStoreCoords(), keyCategories.map((category) => ({
          name: locale === "ne" && category.name_ne ? category.name_ne : category.name_en,
          url: absoluteUrl(localePath(locale, `/category/${category.slug}`)),
        })))}
      />

      {/* Hero */}
      <section className="relative overflow-hidden bg-emerald-900 text-white">
        {/* Wide screens: the banner sits behind the copy as a dimmed backdrop.
            Phones get the same artwork as a clean full-width strip above the
            copy (below) so the slogan and logo are never covered or cropped. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 hidden bg-[url('/images/brand/banner.webp')] bg-cover bg-center sm:block"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 hidden bg-emerald-950/50 sm:block"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/brand/banner.webp"
          alt=""
          width={1200}
          height={514}
          className="block h-auto w-full sm:hidden"
        />
        <div className="relative mx-auto w-full max-w-[1188px] bg-gradient-to-br from-emerald-800 via-emerald-700 to-emerald-900 px-4 py-3 sm:flex sm:min-h-[290px] sm:items-center sm:bg-none sm:px-8 sm:py-0 md:px-12">
          <div className="w-full">
            <h1 className="max-w-2xl text-2xl font-bold leading-tight sm:text-4xl">
              {t("heroTitle")}
            </h1>
            <p className="mt-2 max-w-xl text-base leading-snug text-emerald-50 sm:mt-3 sm:text-lg sm:leading-normal">
              {t("heroSubtitle", { radius: radiusKm })}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:mt-6 sm:flex sm:flex-wrap">
              <Link
                href="/search"
                className={`flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-white px-3 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 sm:flex-none sm:px-5 ${
                  categories.length === 0 ? "col-span-2" : ""
                }`}
              >
                <Search className="h-4 w-4 shrink-0" />
                {t("shopNow")}
              </Link>
              {categories.length > 0 && (
                <Link
                  href="#categories"
                  className="flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-white/40 px-3 text-sm font-semibold text-white hover:bg-white/10 sm:flex-none sm:px-5"
                >
                  {t("browseCategories")}
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1188px] space-y-10 px-4 py-8 sm:px-8 md:px-12">
        {/* Household essentials: text + internal links to the main shelves */}
        {keyCategories.length > 0 && (
          <section>
            <h2 className="text-lg font-bold text-gray-900">
              {t("whatWeDeliverTitle")}
            </h2>
            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-gray-600">
              {t("whatWeDeliverIntro", { radius: radiusKm })}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {keyCategories.map((category) => (
                <Link
                  key={category._id}
                  href={`/category/${category.slug}`}
                  className="rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
                >
                  {locale === "ne" && category.name_ne
                    ? category.name_ne
                    : category.name_en}
                </Link>
              ))}
            </div>
          </section>
        )}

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
                        src={imageSrc(promotion.mediaUrl, 640)}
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

        {/* On sale - its own section right below Offers */}
        <SaleSection initialSales={saleProducts} serverNow={serverNow} />

        {/* Categories */}
        {categories.length > 0 && (
          <section id="categories" className="py-2">
            <h2 className="mb-4 text-lg font-bold text-gray-900">
              {t("browseCategories")}
            </h2>
            <CategoryChips categories={categories} locale={locale} />
          </section>
        )}

        {/* Products */}
        <section>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="min-w-0 truncate text-lg font-bold text-gray-900">
              {featured.length > 0 ? t("featuredProducts") : common("products")}
            </h2>
            <div className="flex shrink-0 items-center gap-2">
              <CatalogViewToggle />
              <Link
                href="/search"
                className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-emerald-700 hover:text-emerald-800"
              >
                {common("viewAll")}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {products.length > 0 ? (
            <ProductCollection products={products} />
          ) : (
            <p className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
              {common("noProducts")}
            </p>
          )}
        </section>

        {/* Category shelves */}
        {categoryRails
          .filter((rail) => rail.products.length > 0)
          .map((rail) => (
            <CategoryShelf
              key={rail.category._id}
              categoryId={rail.category._id}
              name={
                locale === "ne" && rail.category.name_ne
                  ? rail.category.name_ne
                  : rail.category.name_en
              }
              slug={rail.category.slug}
              initialProducts={rail.products}
              total={rail.total}
            />
          ))}

        {/* Local delivery areas */}
        <section>
          <h2 className="mb-2 text-lg font-bold text-gray-900">
            {localT("areasTitle")}
          </h2>
          <p className="mb-4 text-sm text-gray-600">
            {localT("areasIntro", { radius: radiusKm })}
          </p>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {LOCAL_AREAS.map((area) => (
              <Link
                key={area.slug}
                href={`/grocery-delivery/${area.slug}`}
                className="rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
              >
                {localT("areasLink", {
                  area: locale === "ne" ? area.name_ne : area.name_en,
                })}
              </Link>
            ))}
          </div>
          <Link
            href="/delivery"
            className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:text-emerald-800"
          >
            {localT("seeDeliveryInfo")}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>

        <FaqSection title={faqT("title")} items={faqItems} />
      </div>
    </div>
  );
}
