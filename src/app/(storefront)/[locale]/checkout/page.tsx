import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import CheckoutForm from "@/components/checkout/CheckoutForm";
import ChatLinks from "@/components/store/ChatLinks";
import {
  DEFAULT_STORE_PROFILE,
  getStoreProfile,
} from "@/lib/settings";
import type { StoreProfileInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return { title: t("title"), robots: { index: false, follow: false } };
}

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("checkout");

  let profile: StoreProfileInput = DEFAULT_STORE_PROFILE;
  try {
    profile = await getStoreProfile();
  } catch {
    // Fall back to defaults when the database is unreachable.
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold text-gray-900">{t("title")}</h1>
      <div className="mb-6">
        <ChatLinks whatsapp={profile.whatsapp} telegram={profile.telegram} />
      </div>
      <CheckoutForm />
    </div>
  );
}
