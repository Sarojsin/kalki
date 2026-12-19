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
 */
export default function ProductCollection({
  products,
}: {
  products: ProductCardData[];
}) {
  const { view } = useCatalogView();
  const isList = view === "list";

  return (
    <div
      data-product-collection
      className={
        isList
          ? "flex flex-col gap-2 sm:grid sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5"
          : "grid grid-cols-3 gap-1.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5"
      }
    >
      {products.map((product) => (
        <ProductCard
          key={product._id}
          product={product}
          layout={isList ? "row" : "card"}
        />
      ))}
    </div>
  );
}
