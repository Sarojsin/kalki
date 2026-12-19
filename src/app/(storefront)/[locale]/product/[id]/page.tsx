import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import AddToCartButton from "@/components/product/AddToCartButton";
import DeliveryStatusButton from "@/components/delivery/DeliveryStatusButton";
import { LpgInlineNote } from "@/components/product/LpgNote";
import JsonLd from "@/components/seo/JsonLd";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { getCategoryById, getProductBySlugOrId } from "@/lib/catalog";
import { formatRs } from "@/lib/format";
import { imageSrc, DETAIL_WIDTH } from "@/lib/images";
import { isLpgProduct } from "@/lib/lpg";
import { getRadiusKm } from "@/lib/settings";
import {
  breadcrumbJsonLd,
  localePath,
  openGraphFor,
  pageAlternates,
  productJsonLd,
  productSeo,
  twitterFor,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  const product = await getProductBySlugOrId(id);
  if (!product) return {};

  const seo = productSeo(product, locale, await getRadiusKm());

  return {
    title: seo.title,
    description: seo.description,
    alternates: pageAlternates(locale, `/product/${product.slug}`),
    openGraph: openGraphFor({
      ...seo,
      locale,
      path: `/product/${product.slug}`,
      image: product.imageUrl || undefined,
    }),
    twitter: twitterFor({
      ...seo,
      image: product.imageUrl || undefined,
    }),
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const [product, t] = await Promise.all([
    getProductBySlugOrId(id),
    getTranslations("product"),
  ]);

  if (!product) notFound();

  const category = await getCategoryById(product.categoryId);
  const categoryName =
    category &&
    (locale === "ne" && category.name_ne ? category.name_ne : category.name_en);

  // The category slug is authoritative for gas; the name is the fallback when a
  // product is not linked to a category yet.
  const isLpg = isLpgProduct({
    name_en: product.name_en,
    name_ne: product.name_ne,
    categorySlug: category?.slug,
  });

  const name =
    locale === "ne" && product.name_ne ? product.name_ne : product.name_en;
  const description =
    locale === "ne" && product.description_ne
      ? product.description_ne
      : product.description_en;

  const crumbs = [
    { name: "Kalki Store", href: localePath(locale), path: localePath(locale) },
    ...(category && categoryName
      ? [
          {
            name: categoryName,
            href: localePath(locale, `/category/${category.slug}`),
            path: localePath(locale, `/category/${category.slug}`),
          },
        ]
      : []),
    {
      name,
      href: localePath(locale, `/product/${product.slug}`),
      path: localePath(locale, `/product/${product.slug}`),
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <JsonLd data={productJsonLd(product, locale)} />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />

      <Breadcrumbs items={crumbs} />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8">
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          {product.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageSrc(product.imageUrl, DETAIL_WIDTH)}
              alt={`${name}${product.unit ? ` (${product.unit})` : ""} - Kalki Store`}
              width={640}
              height={640}
              decoding="async"
              // `contain` on a square canvas keeps wide packs (gas cylinder)
              // and tall bottles (2 L oil) whole instead of cropping the label.
              className="aspect-square h-auto w-full object-contain p-4 sm:p-6"
            />
          ) : (
            <div className="flex aspect-square items-center justify-center text-sm text-gray-500">
              {t("noImage")}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{name}</h1>
            {locale === "ne" && product.name_en && (
              <p className="mt-1 text-sm text-gray-500">{product.name_en}</p>
            )}
          </div>

          <p className="text-2xl font-bold text-emerald-700">
            {formatRs(product.price)}
          </p>

          <p className="text-sm text-gray-600">
            {t("unit")}: <span className="font-medium">{product.unit}</span>
          </p>

          <p
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              product.inStock
                ? "bg-emerald-50 text-emerald-700"
                : "bg-red-50 text-red-700"
            }`}
          >
            {product.inStock ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <XCircle className="h-3.5 w-3.5" />
            )}
            {product.inStock ? t("inStock") : t("outOfStock")}
          </p>

          {description && (
            <div>
              <h2 className="text-sm font-semibold text-gray-900">
                {t("description")}
              </h2>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-gray-600">
                {description}
              </p>
            </div>
          )}

          {isLpg && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
              <LpgInlineNote text={t("lpgNote")} />
            </div>
          )}

          <div className="pt-2">
            <AddToCartButton product={product} />
          </div>

          {/* One compact row instead of the full checker: the answer is one tap
              away, and the product page stays about the product. It reads the
              same live radius and fee the dialog does. */}
          <DeliveryStatusButton variant="panel" />
        </div>
      </div>
    </div>
  );
}
