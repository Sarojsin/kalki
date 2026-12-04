import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { CartProvider } from "@/context/CartContext";
import Header from "@/components/header/Header";
import "../../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isNe = locale === "ne";

  const title = isNe
    ? "कल्की स्टोर — ताजा किराना डेलिभरी"
    : "Kalki Store — Fresh Grocery Delivery";
  const description = isNe
    ? "काठमाडौंमा ताजा किराना घरैमा डेलिभरी। नगद वा QR अनलाइन भुक्तानी।"
    : "Fresh groceries delivered to your door in Kathmandu. COD + QR online payment.";

  return {
    title,
    description,
    alternates: {
      canonical: isNe ? "/ne" : "/",
      languages: {
        en: "/",
        ne: "/ne",
        "x-default": "/",
      },
    },
    openGraph: {
      title,
      description,
      locale: isNe ? "ne_NP" : "en_NP",
      type: "website",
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

  return (
    <html lang={locale} className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-white text-gray-900">
        <NextIntlClientProvider>
          <CartProvider>
            <Header />
            <main className="flex-1">{children}</main>
          </CartProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
