"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { Globe } from "lucide-react";
import type { Locale } from "@/i18n/routing";

export default function LanguageSwitcher() {
  const locale = useLocale() as Locale;
  const t = useTranslations("nav");
  const router = useRouter();
  const pathname = usePathname();

  const nextLocale: Locale = locale === "en" ? "ne" : "en";

  function switchLanguage() {
    router.replace(pathname, { locale: nextLocale });
  }

  return (
    <button
      type="button"
      onClick={switchLanguage}
      aria-label={t("languageToggle")}
      title={t("languageToggle")}
      className="flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200"
    >
      <Globe className="h-3.5 w-3.5" />
      <span>{locale === "en" ? "नेपाली" : "English"}</span>
    </button>
  );
}
