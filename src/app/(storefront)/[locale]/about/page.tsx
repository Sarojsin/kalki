import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { HeartHandshake, MapPin, ShoppingBasket } from "lucide-react";
import { formatRs } from "@/lib/format";
import { openGraphFor, pageAlternates, twitterFor } from "@/lib/seo";
import {
  DEFAULT_DELIVERY_SETTINGS,
  getDeliverySettings,
  getRadiusKm,
} from "@/lib/settings";
import type { DeliverySettingsInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  const title = t("title");
  const description = t("metaDescription", { radius: await getRadiusKm() });
  return {
    title,
    description,
    alternates: pageAlternates(locale, "/about"),
    openGraph: openGraphFor({ title, description, locale, path: "/about" }),
    twitter: twitterFor({ title, description }),
  };
}

const WHY_KEYS = [
  "quality",
  "prices",
  "variety",
  "freeDelivery",
  "reliable",
  "satisfaction",
] as const;

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("about");

  let delivery: DeliverySettingsInput = DEFAULT_DELIVERY_SETTINGS;
  try {
    delivery = await getDeliverySettings();
  } catch {
    // Keep the documented defaults when the database is unreachable.
  }

  const radiusKm = delivery.maxRadiusKm;
  const freeAbove = delivery.freeDeliveryAbove;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-gray-900">{t("title")}</h1>
      <p className="mt-3 text-sm font-medium text-emerald-700">
        {t("tagline")}
      </p>

      <div className="mt-6 space-y-4 text-sm leading-relaxed text-gray-600">
        <p>{t("welcome")}</p>
        <p>{t("welcome2")}</p>
      </div>

      <section className="mt-8 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
          <ShoppingBasket className="h-5 w-5 text-emerald-600" />
          {t("whatWeCarryTitle")}
        </h2>
        <ul className="mt-3 grid gap-2 text-sm text-gray-600 sm:grid-cols-2">
          {(["groceries", "household", "personalCare", "beverages"] as const).map(
            (key) => (
              <li key={key} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {t(`whatWeCarry.${key}`)}
              </li>
            )
          )}
        </ul>
      </section>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="text-lg font-bold text-gray-900">
          {t("deliveryTitle")}
        </h2>
        <p className="mt-2 text-sm text-gray-600">{t("deliveryIntro")}</p>
        <ul className="mt-3 space-y-2 text-sm text-gray-600">
          <li>
            <strong className="text-gray-800">{t("freeDeliveryLabel")}</strong>{" "}
            {freeAbove !== null
              ? t("freeDeliveryAbove", {
                  radius: radiusKm,
                  amount: formatRs(freeAbove),
                })
              : t("freeDeliveryRadiusOnly", { radius: radiusKm })}
          </li>
          <li>
            <strong className="text-gray-800">
              {t("distanceChargesLabel")}
            </strong>{" "}
            {t("distanceCharges")}
          </li>
          <li>
            <strong className="text-gray-800">{t("orderingLabel")}</strong>{" "}
            {t("ordering")}
          </li>
        </ul>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="text-lg font-bold text-gray-900">{t("missionTitle")}</h2>
          <p className="mt-2 text-sm text-gray-600">{t("mission")}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="text-lg font-bold text-gray-900">{t("visionTitle")}</h2>
          <p className="mt-2 text-sm text-gray-600">{t("vision")}</p>
        </div>
      </section>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
          <HeartHandshake className="h-5 w-5 text-emerald-600" />
          {t("whyTitle")}
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {WHY_KEYS.map((key) => (
            <div key={key} className="rounded-lg bg-gray-50 p-3">
              <p className="text-sm font-semibold text-gray-800">
                {t(`why.${key}.title`)}
              </p>
              <p className="mt-1 text-xs text-gray-600">
                {t(`why.${key}.body`)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <p className="mt-6 flex items-center gap-2 text-sm text-gray-500">
        <MapPin className="h-4 w-4 text-emerald-600" />
        {t("location", { radius: radiusKm })}
      </p>
    </div>
  );
}
