import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Clock, Mail, MapPin, MessageCircle, Navigation, Phone, Send } from "lucide-react";
import JsonLd from "@/components/seo/JsonLd";
import { getStoreCoords } from "@/lib/settings";
import {
  localBusinessJsonLd,
  openGraphFor,
  pageAlternates,
  SITE_CONTACT,
  twitterFor,
} from "@/lib/seo";
import { telegramHref, whatsappHref } from "@/lib/chatLinks";
import {
  DEFAULT_DELIVERY_SETTINGS,
  DEFAULT_STORE_PROFILE,
  getDeliverySettings,
  getStoreProfile,
} from "@/lib/settings";
import type { DeliverySettingsInput, StoreProfileInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  const title = t("title");
  const description = t("metaDescription");
  return {
    title,
    description,
    alternates: pageAlternates(locale, "/contact"),
    openGraph: openGraphFor({ title, description, locale, path: "/contact" }),
    twitter: twitterFor({ title, description }),
  };
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("contact");

  let delivery: DeliverySettingsInput = DEFAULT_DELIVERY_SETTINGS;
  try {
    delivery = await getDeliverySettings();
  } catch {
    // Fall back to defaults when the database is unreachable.
  }

  let profile: StoreProfileInput = DEFAULT_STORE_PROFILE;
  try {
    profile = await getStoreProfile();
  } catch {
    // Fall back to defaults when the database is unreachable.
  }

  const geo = await getStoreCoords();
  const mapUrl =
    profile.googleMapsUrl || `https://maps.google.com/?q=${geo.lat},${geo.lng}`;
  const whatsappUrl = whatsappHref(profile.whatsapp || SITE_CONTACT.whatsapp);
  const telegramUrl = telegramHref(profile.telegram);

  // Admin-editable store profile wins; the constants are only a fallback.
  const contactPhone = profile.phone || SITE_CONTACT.phone;
  const contactEmail = profile.email || SITE_CONTACT.email;
  const contactAddress = profile.address || SITE_CONTACT.addressLine;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <JsonLd
        data={localBusinessJsonLd(delivery.storeHours, {
          phone: contactPhone,
          email: contactEmail,
          address: contactAddress,
          mapsUrl: profile.googleMapsUrl,
          facebookUrl: profile.facebookUrl,
          instagramUrl: profile.instagramUrl,
        }, geo)}
      />
      <h1 className="text-3xl font-bold text-gray-900">{t("title")}</h1>
      <p className="mt-2 text-sm text-gray-600">{t("intro")}</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5 text-sm">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400">
            {t("reachUs")}
          </h2>
          <ul className="space-y-3 text-gray-700">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{contactAddress}</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-emerald-600" />
              <a href={`tel:${contactPhone}`} className="hover:text-emerald-700">
                {contactPhone}
              </a>
            </li>
            {whatsappUrl && (
              <li className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 shrink-0 text-emerald-600" />
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-emerald-700"
                >
                  {t("whatsapp")}
                </a>
              </li>
            )}
            {telegramUrl && (
              <li className="flex items-center gap-2">
                <Send className="h-4 w-4 shrink-0 text-sky-600" />
                <a
                  href={telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-sky-700"
                >
                  {t("telegram")}
                </a>
              </li>
            )}
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-emerald-600" />
              <a
                href={`mailto:${contactEmail}`}
                className="hover:text-emerald-700"
              >
                {contactEmail}
              </a>
            </li>
          </ul>
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <Navigation className="h-3.5 w-3.5" />
            {t("openMap")}
          </a>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 text-sm">
          <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
            <Clock className="h-3.5 w-3.5" />
            {t("hours")}
          </h2>
          <ul className="space-y-1 text-gray-700">
            {DAY_KEYS.map((day) => {
              const hours = delivery.storeHours.days[day];
              return (
                <li key={day} className="flex justify-between gap-4">
                  <span>{t(`days.${day}`)}</span>
                  <span className={hours.closed ? "text-red-600" : "text-gray-600"}>
                    {hours.closed
                      ? t("closed")
                      : `${hours.open} – ${hours.close}`}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs text-gray-500">{t("hoursNote")}</p>
        </div>
      </div>
    </div>
  );
}
