"use client";

import { List, LayoutGrid } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCatalogView } from "@/context/CatalogViewContext";

/**
 * Phone-only control. The desktop catalogue has one established layout, so the
 * toggle disappears at `sm` and the collection CSS forces cards back on.
 */
export default function CatalogViewToggle() {
  const t = useTranslations("catalog");
  const { view, toggleView } = useCatalogView();
  const showingList = view === "list";

  return (
    <button
      type="button"
      onClick={toggleView}
      aria-pressed={showingList}
      aria-label={showingList ? t("showGrid") : t("showList")}
      title={showingList ? t("showGrid") : t("showList")}
      className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 text-xs font-medium text-emerald-800 hover:border-emerald-400 hover:bg-emerald-50 sm:hidden"
    >
      {showingList ? (
        <LayoutGrid className="h-4 w-4 shrink-0" />
      ) : (
        <List className="h-4 w-4 shrink-0" />
      )}
      <span>{showingList ? t("grid") : t("list")}</span>
    </button>
  );
}
