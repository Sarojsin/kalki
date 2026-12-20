import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { MapPin, Phone, Truck } from "lucide-react";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import FaqSection from "@/components/seo/FaqSection";
import JsonLd from "@/components/seo/JsonLd";
import { formatRs } from "@/lib/format";
import { getActiveCategories } from "@/lib/catalog";
import { fillRadius } from "@/lib/categoryContent";
import { getLocalArea, LOCAL_AREAS } from "@/lib/localAreas";
import {
  absoluteUrl,
  breadcrumbJsonLd,
  localePath,
  localBusinessJsonLd,
  openGraphFor,
  pageAlternates,
  SITE_CONTACT,
  twitterFor,
} from "@/lib/seo";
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

export function generateStaticParams() {
  return LOCAL_AREAS.map((area) => ({ area: area.slug }));
}

function areaPath(slug: string) {
  return `/grocery-delivery/${slug}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; area: string }>;
}): Promise<Metadata> {
  const { locale, area: slug } = await params;
  const area = getLocalArea(slug);
  if (!area) return {};

  const isNe = locale === "ne";
  const radiusKm = await getRadiusKm();
  const title = fillRadius(isNe ? area.title_ne : area.title_en, radiusKm);
  const description = fillRadius(
    isNe ? area.description_ne : area.description_en,
    radiusKm
  );
  const path = areaPath(area.slug);

  return {
    title,
    description,
    alternates: pageAlternates(locale, path),
    openGraph: openGraphFor({ title, description, locale, path }),
    twitter: twitterFor({ title, description }),
  };
}

export default async function LocalAreaPage({
  params,
}: {
  params: Promise<{ locale: string; area: string }>;
}) {
  const { locale, area: slug } = await params;
  setRequestLocale(locale);

  const area = getLocalArea(slug);
  if (!area) notFound();

  const isNe = locale === "ne";
  const [t, categories] = await Promise.all([
    getTranslations("local"),
    getActiveCategories(),
  ]);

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

  let profile: StoreProfileInput = DEFAULT_STORE_PROFILE;
  try {
    profile = await getStoreProfile();
  } catch {
    // Fall back to defaults when the database is unreachable.
  }

  const name = isNe ? area.name_ne : area.name_en;
  const intro = (isNe ? area.intro_ne : area.intro_en).map((paragraph) =>
    fillRadius(paragraph, delivery.maxRadiusKm)
  );
  const landmarks = isNe ? area.landmarks_ne : area.landmarks_en;
  const faqs = (isNe ? area.faqs_ne : area.faqs_en).map((item) => ({
    q: fillRadius(item.q, delivery.maxRadiusKm),
    a: fillRadius(item.a, delivery.maxRadiusKm),
  }));
  const path = areaPath(area.slug);

  const contactPhone = profile.phone || SITE_CONTACT.phone;
  const contactAddress = profile.address || SITE_CONTACT.addressLine;
  const mapsUrl = profile.googleMapsUrl || "";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <JsonLd
        data={localBusinessJsonLd(delivery.storeHours, {
          phone: contactPhone,
          email: profile.email,
          address: contactAddress,
          mapsUrl: profile.googleMapsUrl,
          facebookUrl: profile.facebookUrl,
          instagramUrl: profile.instagramUrl,
        }, await getStoreCoords(), keyCategories.map((category) => ({
          name: isNe && category.name_ne ? category.name_ne : category.name_en,
          url: absoluteUrl(localePath(locale, `/category/${category.slug}`)),
        })))}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t("home"), path: localePath(locale) },
          { name: name, path: localePath(locale, path) },
        ])}
      />

      <Breadcrumbs
        items={[
          { name: t("home"), href: "/" },
          { name: name },
        ]}
      />

      <h1 className="text-3xl font-bold text-gray-900">
        {isNe
          ? `${name} मा किराना होम डेलिभरी`
          : `Grocery Home Delivery in ${name}`}
      </h1>

      <div className="mt-3 space-y-3 text-sm leading-relaxed text-gray-600">
        {intro.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/search"
          className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          {t("orderOnline")}
        </Link>
        <Link
          href="/delivery"
          className="rounded-lg border border-emerald-200 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
        >
          {t("seeDeliveryInfo")}
        </Link>
      </div>

      <section className="mt-8 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
          <MapPin className="h-5 w-5 text-emerald-600" />
          {t("landmarksTitle", { area: name })}
        </h2>
        <ul className="mt-3 grid gap-2 text-sm text-gray-600 sm:grid-cols-2">
          {landmarks.map((landmark) => (
            <li key={landmark} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
              {landmark}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold text-emerald-900">
          <Truck className="h-5 w-5" />
          {t("feesTitle")}
        </h2>
        <p className="mt-2 text-sm text-emerald-900">
          {t("feesNote")}
        </p>
        {delivery.freeDeliveryAbove !== null && (
          <p className="mt-2 text-sm font-medium text-emerald-900">
            {t("freeDelivery", {
              radius: delivery.maxRadiusKm,
              amount: formatRs(delivery.freeDeliveryAbove),
            })}
          </p>
        )}
      </section>

      {keyCategories.length > 0 && (
        <section className="mt-6">
          <h2 className="text-xl font-bold text-gray-900">
            {t("categoriesTitle")}
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            {t("categoriesNote")}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {keyCategories.map((category) => (
              <Link
                key={category._id}
                href={`/category/${category.slug}`}
                className="rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
              >
                {isNe && category.name_ne
                  ? category.name_ne
                  : category.name_en}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5 text-sm text-gray-600">
        <h2 className="text-lg font-bold text-gray-900">{t("shopTitle")}</h2>
        <ul className="mt-3 space-y-2">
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
        </ul>
        {mapsUrl && (
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block text-sm font-semibold text-emerald-700 hover:text-emerald-800"
          >
            {t("directions")}
          </a>
        )}
      </section>

      <section className="mt-6">
        <h2 className="text-xl font-bold text-gray-900">
          {t("otherAreas")}
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {LOCAL_AREAS.filter((other) => other.slug !== area.slug).map(
            (other) => (
              <li key={other.slug}>
                <Link
                  href={`/grocery-delivery/${other.slug}`}
                  className="inline-block rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-sm text-emerald-700 hover:bg-emerald-50"
                >
                  {isNe ? other.name_ne : other.name_en}
                </Link>
              </li>
            )
          )}
        </ul>
      </section>

      <FaqSection title={t("faqTitle", { area: name })} items={faqs} />
    </div>
  );
}
