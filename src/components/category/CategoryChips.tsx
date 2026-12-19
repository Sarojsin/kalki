"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { ChevronRight, LayoutGrid, Search, Tag, X } from "lucide-react";
import { imageSrc } from "@/lib/images";
import {
  CATEGORY_GROUPS,
  CATEGORY_PRIORITY,
  categoryGroupFor,
} from "@/lib/categoryGroups";

export interface CategoryChipData {
  _id: string;
  slug: string;
  name_en: string;
  name_ne?: string;
  imageUrl?: string;
}

function CategoryIcon({
  category,
  className,
}: {
  category: CategoryChipData;
  className: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = imageSrc(category.imageUrl, 96);
  // The browser can finish a failed request before React hydrates, in which
  // case `onError` never runs. Checking the image node when it mounts covers
  // that cached-404 case instead of leaving a broken icon in the chip.
  const checkFailed = useCallback((node: HTMLImageElement | null) => {
    if (!node) return;
    if (node.complete) {
      if (node.naturalWidth === 0) setFailed(true);
      return;
    }
    node.addEventListener("error", () => setFailed(true), { once: true });
  }, []);

  if (!src || failed) {
    return (
      <span
        className={`${className} flex items-center justify-center rounded-full bg-emerald-100 text-emerald-700`}
      >
        <Tag aria-hidden="true" className="h-3 w-3" />
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={checkFailed}
      src={src}
      alt=""
      className={`${className} rounded-full object-cover`}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

/**
 * The category picker shown on the home and search pages.
 *
 * Phones get a swipeable strip plus an All button that opens a searchable,
 * grouped bottom sheet. From `sm` up the original wrapped chip row is kept.
 */
export default function CategoryChips({
  categories,
  locale,
}: {
  categories: CategoryChipData[];
  locale: string;
}) {
  const t = useTranslations("categoryPicker");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const allButtonRef = useRef<HTMLButtonElement>(null);

  function nameFor(category: CategoryChipData) {
    return locale === "ne" && category.name_ne
      ? category.name_ne
      : category.name_en;
  }

  function close() {
    setOpen(false);
    setQuery("");
  }

  useEffect(() => {
    if (!open) return;

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    inputRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        setQuery("");
        allButtonRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Staples first: Rice and Oil & Ghee used to sit near the end of the strip,
  // behind chocolate and biscuits, which made a weekly shop harder than it
  // needed to be on a phone. Chips that are not in a named aisle keep their
  // catalogue order after the known ones.
  const ordered = useMemo(() => {
    const rank = (slug: string) => {
      const index = CATEGORY_PRIORITY.indexOf(slug);
      return index === -1 ? Number.MAX_SAFE_INTEGER : index;
    };
    return categories
      .map((category, index) => ({ category, index, rank: rank(category.slug) }))
      .sort((a, b) => a.rank - b.rank || a.index - b.index)
      .map((entry) => entry.category);
  }, [categories]);

  const grouped = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matches = ordered.filter((category) => {
      if (!needle) return true;
      return [category.name_en, category.name_ne, category.slug]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle));
    });

    return CATEGORY_GROUPS.map((group) => ({
      ...group,
      categories: matches.filter(
        (category) => categoryGroupFor(category.slug) === group.id
      ),
    })).filter((group) => group.categories.length > 0);
  }, [ordered, query]);

  function chip(category: CategoryChipData) {
    const name = nameFor(category);
    return (
      <Link
        key={category._id}
        href={`/category/${category.slug}`}
        className="group inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-200 bg-white/80 px-3 text-xs font-medium text-emerald-900 transition hover:border-emerald-400 hover:bg-emerald-700 hover:text-white"
      >
        <CategoryIcon category={category} className="h-5 w-5 shrink-0" />
        <span className="line-clamp-1">{name}</span>
      </Link>
    );
  }

  return (
    <>
      {/* Phones: one swipeable row plus the always-reachable All button. */}
      <div className="flex items-center gap-2 sm:hidden">
        <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {ordered.map(chip)}
        </div>
        <button
          ref={allButtonRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={open}
          className="inline-flex h-11 shrink-0 items-center gap-1 rounded-full border border-emerald-300 bg-white px-3 text-xs font-semibold text-emerald-800 shadow-sm hover:border-emerald-500 hover:bg-emerald-50"
        >
          <LayoutGrid aria-hidden="true" className="h-4 w-4" />
          {t("all")}
        </button>
      </div>

      {/* Tablets and desktop keep the established wrapped row. */}
      <div className="hidden flex-wrap gap-2 sm:flex">{categories.map(chip)}</div>

      {open && (
        <div className="fixed inset-0 z-[60] sm:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            aria-hidden="true"
            onClick={close}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="category-sheet-title"
            className="absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-2xl bg-white shadow-2xl pb-[var(--safe-bottom)]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="h-1 w-8 rounded-full bg-gray-300" aria-hidden="true" />
                <h2
                  id="category-sheet-title"
                  className="truncate text-base font-bold text-gray-900"
                >
                  {t("title")}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  close();
                  allButtonRef.current?.focus();
                }}
                aria-label={t("close")}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>

            <div className="border-b border-gray-100 px-4 py-3">
              <div className="flex h-11 items-center gap-2 rounded-lg border border-gray-300 px-3 focus-within:border-emerald-500 focus-within:ring-1 focus-within:ring-emerald-500">
                <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-gray-400" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t("searchPlaceholder")}
                  aria-label={t("searchPlaceholder")}
                  maxLength={40}
                  className="min-w-0 flex-1 bg-transparent text-base text-gray-900 outline-none placeholder:text-gray-400"
                />
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-2">
              <Link
                href="/search"
                onClick={close}
                className="flex min-h-12 items-center justify-between gap-2 rounded-lg px-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
              >
                <span className="flex items-center gap-2">
                  <LayoutGrid aria-hidden="true" className="h-4 w-4" />
                  {t("allProducts")}
                </span>
                <ChevronRight aria-hidden="true" className="h-4 w-4 text-emerald-500" />
              </Link>

              {grouped.length === 0 ? (
                <p className="px-2 py-8 text-center text-sm text-gray-500">
                  {t("noResults")}
                </p>
              ) : (
                grouped.map((group) => (
                  <section key={group.id} className="mt-3 first:mt-1">
                    <h3 className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                      {t(group.labelKey)}
                    </h3>
                    <ul>
                      {group.categories.map((category) => (
                        <li key={category._id}>
                          <Link
                            href={`/category/${category.slug}`}
                            onClick={close}
                            className="flex min-h-12 items-center gap-3 rounded-lg px-2 text-sm font-medium text-gray-800 hover:bg-emerald-50"
                          >
                            <CategoryIcon
                              category={category}
                              className="h-8 w-8 shrink-0"
                            />
                            <span className="min-w-0 flex-1 truncate">
                              {nameFor(category)}
                            </span>
                            <ChevronRight
                              aria-hidden="true"
                              className="h-4 w-4 shrink-0 text-gray-400"
                            />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
