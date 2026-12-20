import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { CartProvider } from "@/context/CartContext";
import { CatalogViewProvider } from "@/context/CatalogViewContext";
import Header from "@/components/header/Header";
import { DeliveryDialogProvider } from "@/components/delivery/DeliveryDialogProvider";
import Footer from "@/components/footer/Footer";
import { SITE_URL, openGraphFor, twitterFor } from "@/lib/seo";
import { fontClasses, latinFontClasses } from "../../fonts";
import { telegramHref, whatsappHref } from "@/lib/chatLinks";
import { getStoreProfile, getDeliverySettings } from "@/lib/settings";
import "../../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  // `cover` lets the page paint under the notch and rounded corners; the layout
  // keeps content clear of them with the safe-area insets in globals.css.
  viewportFit: "cover",
  // Phone browser chrome takes the header colour, so the sticky header does not
  // sit under a differently coloured bar.
  themeColor: "#ffffff",
  // Every surface is designed light; this stops Android's forced dark mode from
  // recolouring form controls and scrollbars.
  colorScheme: "light",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isNe = locale === "ne";

  let radiusKm = 8;
  try {
    const deliverySettings = await getDeliverySettings();
    radiusKm = deliverySettings.maxRadiusKm;
  } catch {
    // Keep the default radius when settings cannot be read.
  }

  const title = isNe
    ? "कल्की स्टोर — काठमाडौं र ललितपुरमा किराना र ग्यास डेलिभरी"
    : "Kalki Store — Grocery, Gas, Rice & Dal Delivery";
  const description = isNe
    ? `मच्छेगाउँबाट ${radiusKm} किमीभित्र काठमाडौं र ललितपुरभरि किराना, ग्यास, चामल र दाल घरैमा डेलिभरी। नगद वा QR अनलाइन भुक्तानी।`
    : `Grocery, LPG gas, rice and dal delivered across Kathmandu & Lalitpur within ${radiusKm} km of Machhegaun. Cash or QR payment.`;

  // Search Console / Bing ownership verification. Both are optional: when the
  // env vars are unset the meta tags are simply omitted.
  const googleVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim();
  const bingVerification = process.env.BING_SITE_VERIFICATION?.trim();

  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    openGraph: openGraphFor({ title, description, locale }),
    twitter: twitterFor({ title, description }),
    verification: {
      ...(googleVerification ? { google: googleVerification } : {}),
      ...(bingVerification
        ? { other: { "msvalidate.01": bingVerification } }
        : {}),
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  let radiusKm = 8;
  try {
    const deliverySettings = await getDeliverySettings();
    radiusKm = deliverySettings.maxRadiusKm;
  } catch {
    // Keep the default radius if settings cannot be read.
  }

  let whatsapp: string | null = null;
  let telegram: string | null = null;
  let phone: string | null = null;
  let email: string | null = null;
  let address: string | null = null;
  let mapsUrl: string | null = null;
  let facebookUrl: string | null = null;
  let instagramUrl: string | null = null;
  try {
    const profile = await getStoreProfile();
    whatsapp = whatsappHref(profile.whatsapp);
    telegram = telegramHref(profile.telegram);
    phone = profile.phone || null;
    email = profile.email || null;
    address = profile.address || null;
    mapsUrl = profile.googleMapsUrl || null;
    facebookUrl = profile.facebookUrl || null;
    instagramUrl = profile.instagramUrl || null;
  } catch {
    // Footer contact details are optional; skip them if settings cannot be read.
  }

  return (
    <html
      lang={locale}
      className={`h-full antialiased ${locale === "ne" ? fontClasses : latinFontClasses}`}
    >
      <body className="min-h-full flex flex-col bg-emerald-50 text-gray-900">
        <NextIntlClientProvider>
          <CartProvider>
            <CatalogViewProvider>
              {/* One delivery checker dialog per page; the header button, the
                  product-page row and the cart row all open this instance. */}
              <DeliveryDialogProvider>
                <Header />
                <main className="flex-1">{children}</main>
                <Footer
                  whatsapp={whatsapp}
                  telegram={telegram}
                  phone={phone}
                  email={email}
                  address={address}
                  mapsUrl={mapsUrl}
                  facebookUrl={facebookUrl}
                  instagramUrl={instagramUrl}
                  radiusKm={radiusKm}
                />
              </DeliveryDialogProvider>
            </CatalogViewProvider>
          </CartProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
