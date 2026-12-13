import { getStoreCoords } from "./config";
import type { StoreHours } from "./storeHours";

export const SITE_NAME = "Kalki Store";

/** Public base URL. APP_URL is required in production. */
export const SITE_URL = (
  process.env.APP_URL || "https://kalkistore.com.np"
).replace(/\/+$/, "");

const OWNER_WHATSAPP = (process.env.OWNER_WHATSAPP || "").replace(/[^0-9]/g, "");

/** "+977-9820243416" from the digits stored in OWNER_WHATSAPP. */
function formatNepaliPhone(digits: string): string {
  if (digits.length === 13 && digits.startsWith("977")) {
    return `+977-${digits.slice(3)}`;
  }
  if (digits.length === 10) return `+977-${digits}`;
  return "";
}

/**
 * Public contact details shown on the storefront, footer and structured data.
 * The phone comes from OWNER_WHATSAPP so it can never drift from the number the
 * order notifications use. Set OWNER_EMAIL before launch - search engines read
 * this through the LocalBusiness JSON-LD.
 */
export const SITE_CONTACT = {
  phone: formatNepaliPhone(OWNER_WHATSAPP) || "+977-98XXXXXXXX",
  whatsapp: formatNepaliPhone(OWNER_WHATSAPP) || "+977-98XXXXXXXX",
  email: process.env.OWNER_EMAIL || "hello@kalkistore.com.np",
  addressLine: "Kathmandu, Nepal",
  city: "Kathmandu",
  region: "Bagmati",
  country: "NP",
};

export const LOCALES = ["en", "ne"] as const;

/** Locale-aware path: "/" for en, "/ne" for ne (localePrefix "as-needed"). */
export function localePath(locale: string, path = ""): string {
  const suffix = path ? (path.startsWith("/") ? path : `/${path}`) : "";
  return locale === "ne" ? `/ne${suffix}` : suffix || "/";
}

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Canonical + hreflang alternates for a page available in both locales. */
export function pageAlternates(locale: string, path = "") {
  const en = path || "/";
  const ne = `/ne${path}`;
  return {
    canonical: locale === "ne" ? ne : en,
    languages: {
      en,
      ne,
      "x-default": en,
    },
  };
}

const DAY_NAMES: Record<string, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

/** Contact overrides from the admin-editable store profile. */
export interface StoreContactOverride {
  phone?: string;
  email?: string;
  address?: string;
}

export function localBusinessJsonLd(
  storeHours?: StoreHours,
  contact?: StoreContactOverride
) {
  const geo = getStoreCoords();
  const phone = contact?.phone || SITE_CONTACT.phone;
  const email = contact?.email || SITE_CONTACT.email;
  const streetAddress = contact?.address || SITE_CONTACT.addressLine;
  const openingHours = storeHours
    ? Object.entries(storeHours.days)
        .filter(([, day]) => !day.closed)
        .map(([key, day]) => ({
          "@type": "OpeningHoursSpecification",
          dayOfWeek: `https://schema.org/${DAY_NAMES[key] ?? key}`,
          opens: day.open,
          closes: day.close,
        }))
    : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "GroceryStore",
    name: SITE_NAME,
    url: SITE_URL,
    telephone: phone,
    email: email,
    priceRange: "Rs",
    currenciesAccepted: "NPR",
    paymentAccepted: "Cash, QR code",
    areaServed: { "@type": "City", name: "Kathmandu" },
    address: {
      "@type": "PostalAddress",
      streetAddress: streetAddress,
      addressLocality: SITE_CONTACT.city,
      addressRegion: SITE_CONTACT.region,
      addressCountry: SITE_CONTACT.country,
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: geo.lat,
      longitude: geo.lng,
    },
    openingHoursSpecification: openingHours,
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: [...LOCALES],
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export interface SeoProduct {
  _id: string;
  name_en: string;
  name_ne?: string;
  description_en?: string;
  description_ne?: string;
  imageUrl?: string;
  price: number;
  inStock: boolean;
}

export function productJsonLd(product: SeoProduct, locale: string) {
  const name =
    locale === "ne" && product.name_ne ? product.name_ne : product.name_en;
  const description =
    (locale === "ne" && product.description_ne
      ? product.description_ne
      : product.description_en) || name;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description,
    sku: product._id,
    image: product.imageUrl ? [product.imageUrl] : undefined,
    brand: { "@type": "Brand", name: SITE_NAME },
    offers: {
      "@type": "Offer",
      url: absoluteUrl(localePath(locale, `/product/${product._id}`)),
      priceCurrency: "NPR",
      price: product.price,
      availability: product.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };
}

export function breadcrumbJsonLd(
  items: { name: string; path: string }[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function faqJsonLd(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

/** JSON for a <script type="application/ld+json"> tag, escaped against XSS. */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
