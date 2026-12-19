"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";

/**
 * Phone-sized search entry in the sticky header. It is a real form rather than
 * an icon that hides search behind the menu: finding a brand is the fastest
 * route to a repeat purchase on a phone.
 */
export default function HeaderSearch() {
  const t = useTranslations("search");
  const router = useRouter();
  const [query, setQuery] = useState("");

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const term = query.trim();
    router.push(term ? `/search?q=${encodeURIComponent(term)}` : "/search");
  }

  return (
    <form
      onSubmit={submit}
      role="search"
      className="flex h-11 min-w-0 flex-1 items-center gap-1.5 rounded-full bg-gray-100 px-3 md:hidden"
    >
      <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-gray-500" />
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t("placeholder")}
        aria-label={t("title")}
        enterKeyHint="search"
        maxLength={80}
        className="min-w-0 flex-1 bg-transparent text-base text-gray-900 outline-none placeholder:text-gray-500"
      />
    </form>
  );
}
