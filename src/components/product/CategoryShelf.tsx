"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ChevronDown, ChevronRight, Loader2 } from "lucide-react";
import ProductCollection from "@/components/product/ProductCollection";
import { loadMoreCategoryProducts } from "@/app/actions/catalog";
import type { ProductCardData } from "@/components/product/ProductCard";

/**
 * A phone shows one row of three. From `sm` up a shelf shows everything it has
 * loaded, so the first window is five - exactly one full row of the five-column
 * desktop grid - and "Show more" appends five more to keep every desktop row
 * full instead of leaving a single orphan card underneath.
 */
const MOBILE_FIRST = 3;
const MOBILE_STEP = 3;
const DESKTOP_STEP = 5;

/**
 * One category shelf on the home page.
 *
 * Renders through the same `ProductCollection` as Featured products, so the
 * card size, grid and image box are identical. A phone starts with a single
 * row of three and reveals or fetches more through "Show more"; from `sm` up
 * the first five cards are shown and the button appends the next five.
 */
export default function CategoryShelf({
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
  const catalog = useTranslations("catalog");
  const [products, setProducts] = useState(initialProducts);
  const [total, setTotal] = useState(initialTotal);
  // How many of the loaded cards a phone is allowed to show.
  const [mobileVisible, setMobileVisible] = useState(MOBILE_FIRST);
  const [loading, setLoading] = useState(false);

  const hiddenOnPhone = mobileVisible < products.length;
  const moreOnServer = products.length < total;

  function isPhone() {
    return !window.matchMedia("(min-width: 640px)").matches;
  }

  async function showMore() {
    if (loading) return;

    // Cards already downloaded are only hidden by the phone limit - revealing
    // them costs no request.
    if (isPhone() && hiddenOnPhone) {
      setMobileVisible((visible) => visible + MOBILE_STEP);
      return;
    }
    if (!moreOnServer) return;

    const phone = isPhone();
    const limit = phone ? MOBILE_STEP : DESKTOP_STEP;
    setLoading(true);
    try {
      const result = await loadMoreCategoryProducts(
        categoryId,
        products.length,
        limit
      );
      setProducts((previous) => {
        const seen = new Set(previous.map((product) => product._id));
        return [
          ...previous,
          ...result.products.filter((product) => !seen.has(product._id)),
        ];
      });
      setTotal(result.total);
      if (phone) setMobileVisible((visible) => visible + limit);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section data-category-shelf={slug}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="min-w-0 truncate text-lg font-bold text-gray-900">
          {name}
        </h2>
        <Link
          href={`/category/${slug}`}
          className="inline-flex shrink-0 min-h-11 items-center gap-1 text-sm font-medium text-emerald-700 hover:text-emerald-800"
        >
          {t("viewAll")}
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>

      <ProductCollection
        products={products}
        mobileVisibleCount={mobileVisible}
        categorySlug={slug}
      />

      {(hiddenOnPhone || moreOnServer) && (
        // When the only remaining cards are for phones, desktop keeps no
        // button: it is already showing everything loaded.
        <div
          className={`mt-3 flex justify-center ${
            moreOnServer ? "" : "sm:hidden"
          }`}
        >
          <button
            type="button"
            onClick={showMore}
            disabled={loading}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-4 text-sm font-medium text-emerald-800 hover:border-emerald-400 hover:bg-emerald-50 disabled:cursor-wait disabled:opacity-70"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
            {loading ? t("loading") : catalog("showMore")}
          </button>
        </div>
      )}
    </section>
  );
}
