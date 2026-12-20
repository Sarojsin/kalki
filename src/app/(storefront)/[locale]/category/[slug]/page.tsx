import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Truck } from "lucide-react";
import ProductCollection from "@/components/product/ProductCollection";
import CatalogViewToggle from "@/components/product/CatalogViewToggle";
import JsonLd from "@/components/seo/JsonLd";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import FaqSection from "@/components/seo/FaqSection";
import {
  getActiveCategories,
  getCategoryBySlug,
  getProductsByCategory,
} from "@/lib/catalog";
import { fillRadius, getCategoryContent } from "@/lib/categoryContent";
import { LOCAL_AREAS } from "@/lib/localAreas";
import {
  absoluteUrl,
  breadcrumbJsonLd,
  categorySeo,
  itemListJsonLd,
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

  const [products, t, radiusKm, categories] = await Promise.all([
    getProductsByCategory(category._id),
    getTranslations("category"),
    getRadiusKm(),
    getActiveCategories(),
  ]);

  const isNe = locale === "ne";
  const name =
    isNe && category.name_ne ? category.name_ne : category.name_en;
  const content = getCategoryContent(category.slug);
  const path = `/category/${category.slug}`;
  const localizedPath = localePath(locale, path);

  const heading = content
    ? fillRadius(isNe ? content.heading_ne : content.heading_en, radiusKm)
    : isNe
      ? `${name} — काठमाडौं र ललितपुरमा डेलिभरी`
      : `${name} Delivery in Kathmandu & Lalitpur`;
  const intro = content
    ? (isNe ? content.intro_ne : content.intro_en).map((p) =>
        fillRadius(p, radiusKm)
      )
    : [];
  const faqs = content
    ? (isNe ? content.faqs_ne : content.faqs_en).map((item) => ({
        q: fillRadius(item.q, radiusKm),
        a: fillRadius(item.a, radiusKm),
      }))
    : [];

  const otherCategories = categories.filter((c) => c.slug !== category.slug);

  return (
    <div className="mx-auto max-w-[1188px] px-4 py-8 sm:px-8 md:px-12">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Kalki Store", path: localePath(locale) },
          { name, path: localizedPath },
        ])}
      />
      <JsonLd
        data={itemListJsonLd({
          name: heading,
          description: content
            ? fillRadius(
                isNe ? content.description_ne : content.description_en,
                radiusKm
              )
            : undefined,
          url: absoluteUrl(localizedPath),
          locale,
          items: products.slice(0, 30).map((product) => ({
            name:
              isNe && product.name_ne ? product.name_ne : product.name_en,
            url: absoluteUrl(
              localePath(locale, `/product/${product.slug || product._id}`)
            ),
          })),
        })}
      />

      <Breadcrumbs
        items={[
          // next-intl Link adds the locale prefix itself, so pass the
          // locale-free path here; the JSON-LD above keeps the prefixed path.
          { name: "Kalki Store", href: "/" },
          { name },
        ]}
      />

      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
            {heading}
          </h1>
          <p className="mt-2 flex items-start gap-2 text-sm text-gray-600">
            <Truck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            {t("deliveryLine", { radius: radiusKm })}
          </p>
        </div>
        <CatalogViewToggle />
      </div>

      {intro.length > 0 && (
        <div className="mb-6 max-w-3xl space-y-2 text-sm leading-relaxed text-gray-600">
          {intro.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      )}

      {products.length > 0 ? (
        <ProductCollection products={products} categorySlug={category.slug} />
      ) : (
        <p className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
          {t("empty")}
        </p>
      )}

      <p className="mt-6 text-xs text-gray-500">
        {t("productsCount", { count: products.length })}
      </p>

      {faqs.length > 0 && (
        <div className="mt-10">
          <FaqSection
            title={t("faqTitle", { category: name })}
            items={faqs}
          />
        </div>
      )}

      <section className="mt-10 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="text-lg font-bold text-gray-900">{t("areasTitle")}</h2>
        <p className="mt-1 text-sm text-gray-600">{t("areasNote")}</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {LOCAL_AREAS.map((area) => (
            <li key={area.slug}>
              <Link
                href={`/grocery-delivery/${area.slug}`}
                className="inline-block rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-sm text-emerald-700 hover:bg-emerald-50"
              >
                {isNe ? area.name_ne : area.name_en}
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href="/delivery"
          className="mt-4 inline-block text-sm font-semibold text-emerald-700 hover:text-emerald-800"
        >
          {t("deliveryInfo")}
        </Link>
      </section>

      {otherCategories.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-bold text-gray-900">
            {t("browseOther")}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {otherCategories.map((other) => (
              <li key={other._id}>
                <Link
                  href={`/category/${other.slug}`}
                  className="inline-block rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 hover:border-emerald-300 hover:text-emerald-700"
                >
                  {isNe && other.name_ne ? other.name_ne : other.name_en}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
