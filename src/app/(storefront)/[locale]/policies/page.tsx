import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { openGraphFor, pageAlternates, twitterFor } from "@/lib/seo";

export const dynamic = "force-static";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "policies" });
  const title = t("title");
  const description = t("metaDescription");
  return {
    title,
    description,
    alternates: pageAlternates(locale, "/policies"),
    openGraph: openGraphFor({ title, description, locale, path: "/policies" }),
    twitter: twitterFor({ title, description }),
  };
}

export default async function PoliciesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("policies");

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-gray-900">{t("title")}</h1>
      <p className="mt-2 text-xs text-gray-400">{t("updated")}</p>

      <section className="mt-8">
        <h2 className="text-xl font-bold text-gray-900">{t("privacyTitle")}</h2>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-gray-600">
          <p>{t("privacyCollected")}</p>
          <p>{t("privacyUse")}</p>
          <p>{t("privacyRetention")}</p>
          <p>{t("privacyThirdParties")}</p>
          <p>{t("privacyRights")}</p>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold text-gray-900">{t("termsTitle")}</h2>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-gray-600">
          <p>{t("termsOrders")}</p>
          <p>{t("termsPricing")}</p>
          <p>{t("termsPayment")}</p>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold text-gray-900">{t("returnsTitle")}</h2>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-gray-600">
          <p>{t("returnsDamaged")}</p>
          <p>{t("returnsRefund")}</p>
        </div>
      </section>
    </div>
  );
}
