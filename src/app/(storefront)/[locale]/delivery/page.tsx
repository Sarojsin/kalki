import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CreditCard, MapPinned, PackageCheck, QrCode, ShoppingCart, Truck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { formatRs } from "@/lib/format";
import { getActiveCategories } from "@/lib/catalog";
import { LOCAL_AREAS } from "@/lib/localAreas";
import { openGraphFor, pageAlternates, twitterFor } from "@/lib/seo";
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
  const t = await getTranslations({ locale, namespace: "delivery" });
  const title = t("title");
  const description = t("metaDescription");
  return {
    title,
    description,
    alternates: pageAlternates(locale, "/delivery"),
    openGraph: openGraphFor({ title, description, locale, path: "/delivery" }),
    twitter: twitterFor({ title, description }),
  };
}

export default async function DeliveryPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, categories] = await Promise.all([
    getTranslations("delivery"),
    getActiveCategories(),
  ]);
  const isNe = locale === "ne";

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

  let delivery: DeliverySettingsInput = DEFAULT_DELIVERY_SETTINGS;
  try {
    delivery = await getDeliverySettings();
  } catch {
    // Fall back to defaults when the database is unreachable.
  }

  const tiers = [...delivery.tiers].sort((a, b) => a.upToKm - b.upToKm);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-gray-900">{t("title")}</h1>
      <p className="mt-2 text-sm text-gray-600">
        {t("intro", { radius: delivery.maxRadiusKm })}
      </p>

      <section className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold text-emerald-900">
          <Truck className="h-5 w-5" />
          {t("freeDeliveryTitle")}
        </h2>
        <p className="mt-2 text-sm text-emerald-900">
          {delivery.freeDeliveryAbove !== null
            ? t("freeDelivery", {
                radius: delivery.maxRadiusKm,
                amount: formatRs(delivery.freeDeliveryAbove),
              })
            : t("freeDeliveryRadiusOnly", { radius: delivery.maxRadiusKm })}
        </p>
      </section>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
          <MapPinned className="h-5 w-5 text-emerald-600" />
          {t("areasTitle")}
        </h2>
        <p className="mt-2 text-sm text-gray-600">{t("areasNote")}</p>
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
      </section>

      {keyCategories.length > 0 && (
        <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="text-lg font-bold text-gray-900">
            {t("categoriesTitle")}
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            {t("categoriesNote")}
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {keyCategories.map((category) => (
              <li key={category._id}>
                <Link
                  href={`/category/${category.slug}`}
                  className="inline-block rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
                >
                  {isNe && category.name_ne
                    ? category.name_ne
                    : category.name_en}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
          <MapPinned className="h-5 w-5 text-emerald-600" />
          {t("tiersTitle")}
        </h2>
        <p className="mt-2 text-sm text-gray-600">{t("tiersNote")}</p>
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-left text-xs uppercase tracking-wide text-gray-400">
              <th className="py-2">{t("distanceColumn")}</th>
              <th className="py-2 text-right">{t("feeColumn")}</th>
            </tr>
          </thead>
          <tbody>
            {tiers.map((tier) => (
              <tr key={tier.upToKm} className="border-b border-gray-100 last:border-0">
                <td className="py-2 text-gray-700">
                  {t("upTo", { km: tier.upToKm })}
                </td>
                <td className="py-2 text-right font-medium text-gray-900">
                  {formatRs(tier.fee)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="text-lg font-bold text-gray-900">{t("howTitle")}</h2>
        <ol className="mt-3 space-y-3 text-sm text-gray-600">
          <li className="flex items-start gap-3">
            <ShoppingCart className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            {t("how1")}
          </li>
          <li className="flex items-start gap-3">
            <PackageCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            {t("how2")}
          </li>
          <li className="flex items-start gap-3">
            <Truck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            {t("how3")}
          </li>
        </ol>
      </section>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="text-lg font-bold text-gray-900">{t("paymentTitle")}</h2>
        <ul className="mt-3 grid gap-3 text-sm text-gray-600 sm:grid-cols-2">
          <li className="flex items-start gap-2">
            <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            {t("paymentCash")}
          </li>
          <li className="flex items-start gap-2">
            <QrCode className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            {t("paymentQr")}
          </li>
        </ul>
      </section>
    </div>
  );
}
