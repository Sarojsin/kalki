"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import ProductCard, { type ProductCardData } from "@/components/product/ProductCard";
import { loadMoreCategoryProducts } from "@/app/actions/catalog";

const PAGE_SIZE = 5;

/**
 * One horizontal, swipeable shelf of products for a category. The arrows move
 * exactly five products at a time; when they reach the end of the loaded window
 * the next five are fetched from the server until the category is exhausted.
 */
export default function ProductRail({
  categoryId,
  name,
  slug,
  initialProducts,
  total: initialTotal,
}: {
  categoryId: string;
  name: string;
  slug: string;
  initialProducts: ProductCardData[];
  total: number;
}) {
  const t = useTranslations("common");
  const scroller = useRef<HTMLDivElement>(null);
  // How many rows we have actually fetched from the server, so pagination
  // never drifts even if a duplicate has to be dropped from the UI.
  const fetchedThrough = useRef(initialProducts.length);
  const [products, setProducts] = useState(initialProducts);
  const [total, setTotal] = useState(initialTotal);
  const [cursor, setCursor] = useState(0);
  const [loading, setLoading] = useState(false);

  const canPrev = cursor > 0;
  const canNext = cursor + PAGE_SIZE < total;

  function stepSize() {
    const first = scroller.current?.firstElementChild as HTMLElement | null;
    return first ? first.offsetWidth + 12 : 180;
  }

  function scrollToIndex(index: number) {
    // Wait for a just-appended card to render before measuring/scrolling.
    requestAnimationFrame(() => {
      scroller.current?.scrollTo({
        left: index * stepSize(),
        behavior: "smooth",
      });
    });
  }

  async function next() {
    if (loading || !canNext) return;
    const target = cursor + PAGE_SIZE;

    if (target >= products.length) {
      setLoading(true);
      try {
        const result = await loadMoreCategoryProducts(categoryId, fetchedThrough.current);
        fetchedThrough.current += result.products.length;
        setProducts((previous) => {
          const seen = new Set(previous.map((product) => product._id));
          return [...previous, ...result.products.filter((product) => !seen.has(product._id))];
        });
        setTotal(result.total);
      } finally {
        setLoading(false);
      }
    }

    setCursor(target);
    scrollToIndex(target);
  }

  function prev() {
    if (!canPrev) return;
    const target = Math.max(0, cursor - PAGE_SIZE);
    setCursor(target);
    scrollToIndex(target);
  }

  if (products.length === 0) return null;

  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="min-w-0 truncate text-lg font-bold text-gray-900">{name}</h2>
        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden text-xs text-gray-500 sm:inline">
            {Math.min(cursor + PAGE_SIZE, total)} / {total}
          </span>
          <Link
            href={`/category/${slug}`}
            className="inline-flex min-h-11 items-center text-sm font-medium text-emerald-700 hover:text-emerald-800 sm:min-h-0"
          >
            {t("viewAll")}
          </Link>
          <button
            type="button"
            onClick={prev}
            disabled={!canPrev}
            aria-label={t("previous")}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-600 hover:border-emerald-300 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-40 sm:h-10 sm:w-10"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={next}
            disabled={!canNext || loading}
            aria-label={t("next")}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-600 hover:border-emerald-300 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-40 sm:h-10 sm:w-10"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={scroller}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {products.map((product) => (
          <div key={product._id} className="w-40 shrink-0 snap-start sm:w-44">
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </section>
  );
}
