"use client";

import { useCallback, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Check, Package, Plus } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatRs } from "@/lib/format";
import { imageSrc, THUMB_WIDTH } from "@/lib/images";
import { isLpgProduct } from "@/lib/lpg";
import { LpgBadge } from "./LpgNote";

export interface ProductCardData {
  _id: string;
  /** Clean URL segment; falls back to the id before the catalogue is backfilled. */
  slug?: string;
  name_en: string;
  name_ne?: string;
  unit: string;
  price: number;
  imageUrl?: string;
  inStock: boolean;
  /** Category URL segment. Only used to flag LPG refills outside the gas shelf. */
  categorySlug?: string;
}

/**
 * `card` is the normal catalogue tile. `row` is the mobile Quick list layout:
 * the same markup turns back into the normal desktop card at `sm` and above,
 * so choosing list view on a phone never changes the desktop catalogue.
 */
export type ProductCardLayout = "card" | "row";

export default function ProductCard({
  product,
  layout = "card",
  className = "",
}: {
  product: ProductCardData;
  layout?: ProductCardLayout;
  /** Extra classes from the collection (e.g. phone-only overflow hiding). */
  className?: string;
}) {
  const locale = useLocale();
  const t = useTranslations("common");
  const productT = useTranslations("product");
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  // A catalogue image can 404 (Cloudinary asset deleted, renamed file). Falling
  // back to the placeholder keeps the card layout intact instead of a broken icon.
  const [imageFailed, setImageFailed] = useState(false);
  // Catch a 404 that finished before hydration attached `onError`.
  const checkImageFailed = useCallback((node: HTMLImageElement | null) => {
    if (!node) return;
    if (node.complete) {
      if (node.naturalWidth === 0) setImageFailed(true);
      return;
    }
    node.addEventListener("error", () => setImageFailed(true), { once: true });
  }, []);

  const name =
    locale === "ne" && product.name_ne ? product.name_ne : product.name_en;
  const isRow = layout === "row";
  const isLpg = isLpgProduct(product);

  // Pack shots have wildly different shapes: a 25 kg rice sack is square, a
  // 2 L bottle is 3x taller than wide, a gas cylinder is wider than it is tall.
  // `object-contain` in a square box shows the whole pack; `cover` used to cut
  // the top and bottom off tall bottles on a phone.
  const src = imageSrc(product.imageUrl, THUMB_WIDTH);

  function handleAdd(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();

    addItem({
      productId: product._id,
      name_en: product.name_en,
      name_ne: product.name_ne || product.name_en,
      unit: product.unit,
      price: product.price,
      imageUrl: product.imageUrl,
    });

    setAdded(true);
    window.setTimeout(() => setAdded(false), 1200);
  }

  return (
    <Link
      href={`/product/${product.slug || product._id}`}
      data-product-card
      className={`${
        isRow
          ? "group relative flex gap-2 overflow-hidden rounded-xl border border-emerald-100 bg-emerald-50 p-2 transition-shadow hover:shadow-md sm:static sm:flex-col sm:gap-0 sm:p-0"
          : "group flex flex-col overflow-hidden rounded-xl border border-emerald-100 bg-emerald-50 transition-shadow hover:shadow-md"
      }${className ? ` ${className}` : ""}`}
    >
      <div
        className={
          isRow
            ? "relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white sm:aspect-square sm:h-auto sm:w-full sm:rounded-none"
            : "relative aspect-[4/3] w-full overflow-hidden bg-white sm:aspect-square"
        }
      >
        {src && !imageFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={checkImageFailed}
            src={src}
            alt={`${name}${product.unit ? ` (${product.unit})` : ""} - Kalki Store`}
            width={400}
            height={400}
            className="h-full w-full object-contain p-1 transition-transform duration-300 group-hover:scale-105 sm:p-2"
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
          />
        ) : (
          // A quiet pack icon reads as an intentional placeholder. A giant
          // initial repeated the product name twice and looked broken.
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-gray-50">
            <Package
              aria-hidden="true"
              className="h-5 w-5 text-emerald-300 sm:h-7 sm:w-7"
            />
          </div>
        )}
        {!product.inStock && (
          <span className="absolute left-1 top-1 rounded-full bg-gray-900/80 px-1.5 py-0.5 text-[9px] font-semibold text-white sm:left-2 sm:top-2 sm:px-2 sm:text-[11px]">
            {t("outOfStock")}
          </span>
        )}
        {/* LPG is sold as a cylinder swap, so even the card has to say so.
            In a phone Quick-list row the image is only 56px wide, so the mark
            waits for the full-width image at `sm`. */}
        {isLpg && (
          <LpgBadge
            label={productT("lpgBadge")}
            title={productT("lpgNote")}
            className={isRow ? "max-sm:hidden" : ""}
          />
        )}
      </div>

      <div
        className={
          isRow
            ? "flex min-w-0 flex-1 flex-col gap-0.5 py-0.5 pr-12 sm:gap-1 sm:p-3"
            : "flex min-w-0 flex-1 flex-col gap-0.5 p-1.5 sm:gap-1 sm:p-3"
        }
      >
        <h3
          className={`line-clamp-2 min-w-0 font-medium leading-tight text-gray-900 sm:text-sm sm:leading-snug ${
            isRow ? "text-xs" : "text-[11px]"
          }`}
        >
          {name}
        </h3>
        <p
          className={
            isRow
              ? "text-[11px] leading-tight text-gray-500 sm:text-xs"
              : "hidden text-xs text-gray-500 sm:block"
          }
        >
          {product.unit}
        </p>

        <div className="mt-auto flex items-center justify-between gap-1 pt-1 sm:items-end sm:gap-2 sm:pt-2">
          <span
            className={`min-w-0 whitespace-nowrap font-semibold tabular-nums text-gray-900 sm:text-sm ${
              isRow ? "text-xs" : "text-[11px]"
            }`}
          >
            {formatRs(product.price)}
          </span>

          <button
            type="button"
            onClick={handleAdd}
            disabled={!product.inStock}
            aria-label={t("addToCart")}
            // 44px square: the minimum comfortable tap target. The icon stays
            // small so the price still dominates the row. In Quick list rows on
            // phones it floats at the right edge, vertically centred, which
            // keeps each row around 72px tall.
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white transition-colors disabled:cursor-not-allowed disabled:bg-gray-300 ${
              isRow
                ? "absolute right-2 top-1/2 -translate-y-1/2 sm:static sm:translate-y-0"
                : ""
            } ${added ? "bg-emerald-700" : "bg-emerald-700 hover:bg-emerald-800"}`}
          >
            {added ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </Link>
  );
}
