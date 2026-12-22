import { getEnvStoreCoords, type StoreCoords } from "./config";
import type { StoreHours } from "./storeHours";
import { fillRadius, getCategoryContent } from "./categoryContent";
import { LOCAL_AREAS } from "./localAreas";

export const SITE_NAME = "Kalki Store";

/** Public base URL. APP_URL is required in production. */
export const SITE_URL = (
  process.env.APP_URL || "https://kalkistore.live"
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
  email: process.env.OWNER_EMAIL || "hello@kalkistore.live",
  addressLine:
    "Matatirtha-Macchegaun Rd, Machhegaun, Chandragiri, Kathmandu 44600",
  city: "Kathmandu",
  region: "Bagmati",
  postalCode: "44600",
  country: "NP",
};

export const LOCALES = ["en", "ne"] as const;

/** hreflang values: a language with the Nepal region, plus a default. */
const HREFLANG: Record<string, string> = { en: "en-NP", ne: "ne-NP" };

/** Google truncates longer titles and descriptions in most results. */
const TITLE_MAX = 60;
const DESCRIPTION_MAX = 155;

/** Collapses whitespace and shortens on a word boundary with an ellipsis. */
export function truncate(text: string, max: number): string {
  const clean = String(text ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const at = cut.lastIndexOf(" ");
  return `${(at > max * 0.5 ? cut.slice(0, at) : cut).trimEnd()}…`;
}

function rupees(amount: number): string {
  return new Intl.NumberFormat("en-IN").format(Math.round(amount));
}

export interface SeoProductInput {
  name_en: string;
  name_ne?: string;
  unit?: string;
  price: number;
  description_en?: string;
  description_ne?: string;
  /** Live delivery radius, injected into fallback copy that quotes it. */
  radiusKm?: number;
}

/**
 * Title and description for a product page.
 *
 * The most useful title carries the intent ("buy"), the place ("Kathmandu") and
 * the price, but it easily exceeds 60 characters, so shorter variants are tried
 * in order instead of truncating the brand away.
 */
export function productSeo(
  product: SeoProductInput,
  locale: string,
  radiusKm?: number
) {
  const isNe = locale === "ne" && product.name_ne;
  const name = isNe ? product.name_ne! : product.name_en;
  const unit = product.unit?.trim();
  const price = rupees(product.price);

  const titles = isNe
    ? [
        `काठमाडौंमा ${name}${unit ? ` (${unit})` : ""} - Rs ${price} | Kalki Store`,
        `काठमाडौंमा ${name} किन्नुहोस् | Kalki Store`,
        `${name} | Kalki Store`,
      ]
    : [
        `Buy ${name}${unit ? ` (${unit})` : ""} in Kathmandu at Rs ${price} | Kalki Store`,
        `Buy ${name} in Kathmandu | Kalki Store`,
        `${name} | Kalki Store`,
      ];

  const brand = " | Kalki Store";
  const title =
    titles.find((candidate) => candidate.length <= TITLE_MAX) ??
    `${truncate(name, TITLE_MAX - brand.length)}${brand}`;

  const own = isNe ? product.description_ne : product.description_en;
  const radius = radiusKm ?? product.radiusKm;
  const deliveryEn = radius
    ? `Home delivery within ${radius} km of Machhegaun.`
    : "Home delivery from our Machhegaun shop.";
  const deliveryNe = radius
    ? `मच्छेगाउँबाट ${radius} किमीभित्र घरैमा डेलिभरी।`
    : "मच्छेगाउँबाट घरैमा डेलिभरी।";
  const description = truncate(
    own ||
      (isNe
        ? `${name}${unit ? ` (${unit})` : ""} - Rs ${price}। ${deliveryNe} नगद वा QR भुक्तानी। Kalki Store बाट अर्डर गर्नुहोस्।`
        : `${name}${unit ? ` (${unit})` : ""} at Rs ${price}. ${deliveryEn} Cash on delivery or QR payment. Order online from Kalki Store.`),
    DESCRIPTION_MAX
  );

  return { title, description };
}

export interface SeoCategoryInput {
  name_en: string;
  name_ne?: string;
  slug?: string;
}

/** Title and description for a category listing. */
export function categorySeo(
  category: SeoCategoryInput,
  locale: string,
  radiusKm?: number
) {
  const isNe = locale === "ne" && category.name_ne;
  const name = isNe ? category.name_ne! : category.name_en;
  const content = category.slug ? getCategoryContent(category.slug) : undefined;
  const radius = radiusKm ?? 8;

  // Hand-written landing copy wins; it targets "gas delivery Kathmandu &
  // Lalitpur" instead of the old generic "Gas online in Kathmandu" title.
  if (content) {
    const rawTitle = isNe ? content.title_ne : content.title_en;
    const rawDescription = isNe
      ? content.description_ne
      : content.description_en;
    return {
      title: truncate(fillRadius(rawTitle, radius), TITLE_MAX),
      description: truncate(fillRadius(rawDescription, radius), DESCRIPTION_MAX),
    };
  }

  const brand = " | Kalki Store";
  const core = isNe
    ? `${name} - काठमाडौं र ललितपुरमा डेलिभरी`
    : `${name} Delivery in Kathmandu & Lalitpur`;

  const deliveryEn = radiusKm
    ? `Home delivery within ${radiusKm} km of our Machhegaun shop across Kathmandu & Lalitpur, cash or QR payment.`
    : "Home delivery across Kathmandu & Lalitpur from our Machhegaun shop, cash or QR payment.";
  const deliveryNe = radiusKm
    ? `मच्छेगाउँ पसलबाट ${radiusKm} किमीभित्र काठमाडौं र ललितपुरभरि घरैमा डेलिभरी, नगद वा QR भुक्तानी - Kalki Store।`
    : "मच्छेगाउँ पसलबाट काठमाडौं र ललितपुरभरि घरैमा डेलिभरी, नगद वा QR भुक्तानी - Kalki Store।";

  return {
    title:
      core.length + brand.length <= TITLE_MAX
        ? `${core}${brand}`
        : `${truncate(core, TITLE_MAX - brand.length)}${brand}`,
    description: truncate(
      isNe
        ? `${name} अनलाइन किन्नुहोस्। ${deliveryNe}`
        : `Shop ${name} online in Kathmandu & Lalitpur. ${deliveryEn}`,
      DESCRIPTION_MAX
    ),
  };
}

/** Title and description for the storefront home page. */
export function homeSeo(locale: string, radiusKm?: number) {
  const radius = radiusKm ?? 8;
  return locale === "ne"
    ? {
        title: truncate(
          "काठमाडौं र ललितपुरमा किराना, ग्यास र चामल डेलिभरी | Kalki Store",
          TITLE_MAX
        ),
        description: truncate(
          `काठमाडौं र ललितपुरभरि — मच्छेगाउँ पसलबाट ${radius} किमीभित्र किराना, ग्यास, चामल, दाल र घरायसी सामान घरैमा डेलिभरी। नगद वा QR भुक्तानी।`,
          DESCRIPTION_MAX
        ),
      }
    : {
        title: truncate(
          "Grocery, Gas, Rice & Dal Delivery in Kathmandu & Lalitpur",
          TITLE_MAX
        ),
        description: truncate(
          `Grocery, LPG gas, rice and dal delivered across Kathmandu & Lalitpur within ${radius} km of our Machhegaun shop. Cash on delivery or QR payment.`,
          DESCRIPTION_MAX
        ),
      };
}

/** Locale-aware path: "/" for en, "/ne" for ne (localePrefix "as-needed"). */
export function localePath(locale: string, path = ""): string {
  const suffix = path ? (path.startsWith("/") ? path : `/${path}`) : "";
  return locale === "ne" ? `/ne${suffix}` : suffix || "/";
}

export function absoluteUrl(path: string): string {
  // Catalogue images can already be absolute (Cloudinary); prefixing those
  // produced "https://site/https://cdn/..." in the Product JSON-LD.
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Static 1200x630 baseline JPEG preview card used when a link is shared. */
export const DEFAULT_OG_IMAGE = "/images/brand/og-preview.jpg";

const OG_IMAGE = {
  url: absoluteUrl(DEFAULT_OG_IMAGE),
  type: "image/jpeg",
  width: 1200,
  height: 630,
  alt: "Kalki Store logo — Fresh Grocery Delivery in Kathmandu",
};

export interface SocialMetaInput {
  title: string;
  description: string;
  locale: string;
  /** Path without the locale prefix, e.g. "/about". */
  path?: string;
  /** Absolute or site-relative image; falls back to the brand card. */
  image?: string;
}

/**
 * Open Graph tags for a page. Messaging apps (WhatsApp, Messenger, Viber) only
 * render a rich preview when og:image and og:url are absolute, so every page
 * repeats these fields instead of relying on the layout defaults.
 */
export function openGraphFor({
  title,
  description,
  locale,
  path = "",
  image,
}: SocialMetaInput) {
  return {
    title,
    description,
    url: absoluteUrl(localePath(locale, path)),
    siteName: SITE_NAME,
    locale: locale === "ne" ? "ne_NP" : "en_NP",
    alternateLocale: locale === "ne" ? ["en_NP"] : ["ne_NP"],
    type: "website" as const,
    images: image ? [{ url: absoluteUrl(image), alt: title }] : [OG_IMAGE],
  };
}

/** Twitter/X reads its own tags; without them the card collapses to plain text. */
export function twitterFor({
  title,
  description,
  image,
}: Pick<SocialMetaInput, "title" | "description" | "image">) {
  return {
    card: "summary_large_image" as const,
    title,
    description,
    images: [image ? absoluteUrl(image) : OG_IMAGE.url],
  };
}

/** hreflang map for a path, shared by page metadata and the sitemap. */
export function languageAlternates(path = ""): Record<string, string> {
  const en = path || "/";
  return {
    [HREFLANG.en!]: en,
    [HREFLANG.ne!]: `/ne${path}`,
    "x-default": en,
  };
}

/** Canonical + hreflang alternates for a page available in both locales. */
export function pageAlternates(locale: string, path = "") {
  return {
    canonical: locale === "ne" ? `/ne${path}` : path || "/",
    languages: languageAlternates(path),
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
  mapsUrl?: string;
  facebookUrl?: string;
  instagramUrl?: string;
}

/**
 * Cities, valley and neighbourhoods the shop delivers to, used by
 * LocalBusiness structured data. The neighbourhood list is the same one the
 * local landing pages are built from, so adding an area page automatically
 * extends areaServed.
 */
const AREA_SERVED = LOCAL_AREAS.map((area) => area.name_en);

/**
 * Schema.org expects an international phone number. The admin profile stores
 * the local Nepali form ("9820243416"), which Google can still parse but is
 * ambiguous outside Nepal, so it is normalised here.
 */
function normalizePhone(phone: string): string {
  const digits = phone.replace(/[^0-9+]/g, "");
  if (/^9\d{9}$/.test(digits)) return `+977-${digits}`;
  if (/^9779\d{9}$/.test(digits)) return `+977-${digits.slice(3)}`;
  return phone;
}

export function localBusinessJsonLd(
  storeHours?: StoreHours,
  contact?: StoreContactOverride,
  geo: StoreCoords = getEnvStoreCoords(),
  catalog?: { name: string; url: string }[]
) {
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

  const sameAs = [contact?.facebookUrl, contact?.instagramUrl].filter(
    (value): value is string => Boolean(value)
  );

  return {
    "@context": "https://schema.org",
    "@type": "GroceryStore",
    "@id": `${SITE_URL}/#store`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: absoluteUrl("/images/brand/logo.jpeg"),
    image: absoluteUrl("/images/brand/banner.jpeg"),
    telephone: normalizePhone(phone),
    email: email,
    priceRange: "Rs",
    currenciesAccepted: "NPR",
    paymentAccepted: "Cash, QR code",
    areaServed: [
      { "@type": "City", name: "Kathmandu" },
      { "@type": "City", name: "Lalitpur" },
      { "@type": "AdministrativeArea", name: "Kathmandu Valley" },
      ...AREA_SERVED.map((name) => ({ "@type": "Place", name })),
    ],
    hasOfferCatalog:
      catalog && catalog.length > 0
        ? {
            "@type": "OfferCatalog",
            name: "Grocery, gas and household essentials",
            itemListElement: catalog.map((item) => ({
              "@type": "Offer",
              itemOffered: {
                "@type": "Service",
                name: item.name,
                url: item.url,
              },
            })),
          }
        : undefined,
    hasMap: contact?.mapsUrl || undefined,
    sameAs: sameAs.length > 0 ? sameAs : undefined,
    address: {
      "@type": "PostalAddress",
      streetAddress: streetAddress,
      addressLocality: SITE_CONTACT.city,
      addressRegion: SITE_CONTACT.region,
      postalCode: SITE_CONTACT.postalCode,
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
  slug?: string;
  name_en: string;
  name_ne?: string;
  description_en?: string;
  description_ne?: string;
  imageUrl?: string;
  unit?: string;
  price: number;
  inStock: boolean;
}

export function productJsonLd(
  product: SeoProduct,
  locale: string,
  category?: string
) {
  const name =
    locale === "ne" && product.name_ne ? product.name_ne : product.name_en;
  const description =
    (locale === "ne" && product.description_ne
      ? product.description_ne
      : product.description_en) || name;
  const url = absoluteUrl(
    localePath(locale, `/product/${product.slug || product._id}`)
  );

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description,
    category: category || undefined,
    sku: product._id,
    url,
    // Schema.org wants an absolute image URL; catalogue images are relative.
    image: product.imageUrl ? [absoluteUrl(product.imageUrl)] : undefined,
    brand: { "@type": "Brand", name: SITE_NAME },
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "NPR",
      price: product.price,
      availability: product.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: SITE_NAME },
    },
  };
}

/** CollectionPage + ItemList for category and other product listings. */
export function itemListJsonLd({
  name,
  description,
  url,
  locale,
  items,
}: {
  name: string;
  description?: string;
  url: string;
  locale: string;
  items: { name: string; url: string }[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description: description || undefined,
    url,
    inLanguage: locale,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        url: item.url,
      })),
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

export interface SeoPerson {
  name: string;
  role?: string;
  bio?: string;
  photoUrl?: string;
  location?: string;
  email?: string;
  website?: string;
  socials?: string[];
}

/**
 * Person structured data for the /developed page. Empty fields are omitted so
 * the markup never contains blank properties the owner did not fill in.
 */
export function personJsonLd(person: SeoPerson, pageUrl: string) {
  const socials = (person.socials ?? []).filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: person.name,
    jobTitle: person.role || undefined,
    description: person.bio || undefined,
    image: person.photoUrl ? absoluteUrl(person.photoUrl) : undefined,
    url: person.website || pageUrl,
    email: person.email || undefined,
    homeLocation: person.location
      ? { "@type": "Place", name: person.location }
      : undefined,
    sameAs: socials.length > 0 ? socials : undefined,
  };
}

/** JSON for a <script type="application/ld+json"> tag, escaped against XSS. */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
