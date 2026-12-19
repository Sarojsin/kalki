import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import JsonLd from "@/components/seo/JsonLd";
import { faqJsonLd, openGraphFor, pageAlternates, twitterFor } from "@/lib/seo";
import { FAQ_KEYS } from "@/lib/faqKeys";
import { DEFAULT_DELIVERY_SETTINGS, getDeliverySettings } from "@/lib/settings";
import type { DeliverySettingsInput } from "@/lib/validation";

// The answers quote the live delivery radius, so a radius change must not wait
// for a rebuild.
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "faq" });
  const title = t("title");
  const description = t("metaDescription");
  return {
    title,
    description,
    alternates: pageAlternates(locale, "/faq"),
    openGraph: openGraphFor({ title, description, locale, path: "/faq" }),
    twitter: twitterFor({ title, description }),
  };
}

export default async function FaqPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("faq");

  let delivery: DeliverySettingsInput = DEFAULT_DELIVERY_SETTINGS;
  try {
    delivery = await getDeliverySettings();
  } catch {
    // Fall back to defaults when the database is unreachable.
  }

  const items = FAQ_KEYS.map((key) => ({
    q: t(`items.${key}.q`),
    a: t(`items.${key}.a`, { radius: delivery.maxRadiusKm }),
  }));

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <JsonLd data={{ ...faqJsonLd(items), inLanguage: locale }} />
      <h1 className="text-3xl font-bold text-gray-900">{t("title")}</h1>
      <p className="mt-2 text-sm text-gray-600">{t("intro")}</p>

      <dl className="mt-6 space-y-4">
        {items.map((item) => (
          <div
            key={item.q}
            className="rounded-xl border border-gray-200 bg-white p-5"
          >
            <dt className="text-sm font-semibold text-gray-900">{item.q}</dt>
            <dd className="mt-2 text-sm leading-relaxed text-gray-600">
              {item.a}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
