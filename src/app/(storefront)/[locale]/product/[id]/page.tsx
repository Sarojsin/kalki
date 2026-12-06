import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import AddToCartButton from "@/components/product/AddToCartButton";
import JsonLd from "@/components/seo/JsonLd";
import { getProductById } from "@/lib/catalog";
import { formatRs } from "@/lib/format";
import {
  breadcrumbJsonLd,
  localePath,
  pageAlternates,
  productJsonLd,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  const product = await getProductById(id);
  if (!product) return {};

  const name =
    locale === "ne" && product.name_ne ? product.name_ne : product.name_en;

  return {
    title: name,
    description: product.description_en || product.description_ne || name,
    alternates: pageAlternates(locale, `/product/${product._id}`),
    openGraph: product.imageUrl ? { images: [product.imageUrl] } : undefined,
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
    getProductById(id),
    getTranslations("product"),
  ]);

  if (!product) notFound();

  const name =
    locale === "ne" && product.name_ne ? product.name_ne : product.name_en;
  const description =
    locale === "ne" && product.description_ne
      ? product.description_ne
      : product.description_en;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <JsonLd data={productJsonLd(product, locale)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Kalki Store", path: localePath(locale) },
          { name, path: localePath(locale, `/product/${product._id}`) },
        ])}
      />
      <Link
        href="/search"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft className="h-4 w-4" />
        {t("backToCategory")}
      </Link>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
          {product.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.imageUrl}
              alt={name}
              className="h-80 w-full object-cover"
            />
          ) : (
            <div className="flex h-80 items-center justify-center text-sm text-gray-400">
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

          <div className="pt-2">
            <AddToCartButton product={product} />
          </div>
        </div>
      </div>
    </div>
  );
}
