"use client";

import ProductCard, {
  type ProductCardData,
} from "@/components/product/ProductCard";
import { useCatalogView } from "@/context/CatalogViewContext";

/**
 * The single responsive product collection used by every vertical grid.
 *
 * Grid mode: three dense columns on phones, then the established 3/4/5 column
 * desktop layout. List mode: compact rows on phones, but `sm:` overrides in
 * ProductCard turn the same DOM back into the normal desktop cards.
 *
 * `mobileVisibleCount` lets a home-page shelf start with one row on a phone
 * while `sm` and up still render every product it has loaded.
 */
export default function ProductCollection({
  products,
  mobileVisibleCount,
  categorySlug,
}: {
  products: ProductCardData[];
  mobileVisibleCount?: number;
  /** Category the collection belongs to; flags LPG refills even if renamed. */
  categorySlug?: string;
}) {
  const { view } = useCatalogView();
  const isList = view === "list";
  const limit =
    typeof mobileVisibleCount === "number"
      ? Math.max(0, mobileVisibleCount)
      : products.length;

  return (
    <div
      data-product-collection
      className={
        isList
          ? "flex flex-col gap-2 sm:grid sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5"
          : "grid grid-cols-3 gap-1.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5"
      }
    >
      {products.map((product, index) => {
        // Phones hide the overflow so a shelf stays one row until "Show more".
        // `max-sm:` adds nothing at `sm` and up, so desktop classes are exactly
        // the same as a collection with no limit.
        const overPhoneLimit = index >= limit;

        return (
          <ProductCard
            key={product._id}
            product={
              categorySlug ? { ...product, categorySlug } : product
            }
            layout={isList ? "row" : "card"}
            className={overPhoneLimit ? "max-sm:hidden" : undefined}
          />
        );
      })}
    </div>
  );
}
