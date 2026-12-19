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
      // 44px tall on touch; the visual pill stays compact on wide screens.
      className="flex h-11 items-center gap-1.5 rounded-full bg-gray-100 px-3 text-xs font-medium text-gray-700 hover:bg-gray-200 sm:h-9"
    >
      <Globe className="h-4 w-4 shrink-0" />
      <span className="whitespace-nowrap">{locale === "en" ? "नेपाली" : "English"}</span>
    </button>
  );
}
