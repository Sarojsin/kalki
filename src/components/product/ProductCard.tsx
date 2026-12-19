"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Check, Plus } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatRs } from "@/lib/format";
import { imageSrc, THUMB_WIDTH } from "@/lib/images";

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
}

export default function ProductCard({ product }: { product: ProductCardData }) {
  const locale = useLocale();
  const t = useTranslations("common");
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  // A catalogue image can 404 (Cloudinary asset deleted, renamed file). Falling
  // back to the placeholder keeps the card layout intact instead of a broken icon.
  const [imageFailed, setImageFailed] = useState(false);

  const name =
    locale === "ne" && product.name_ne ? product.name_ne : product.name_en;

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
      className="group flex flex-col overflow-hidden rounded-xl border border-emerald-100 bg-emerald-50 transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-square w-full overflow-hidden bg-white">
        {src && !imageFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={`${name}${product.unit ? ` (${product.unit})` : ""} - Kalki Store`}
            width={400}
            height={400}
            className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-emerald-50 to-gray-50 px-3 text-center">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700"
            >
              {name.charAt(0).toUpperCase()}
            </span>
            <span className="line-clamp-2 text-xs font-medium leading-tight text-gray-500">
              {name}
            </span>
          </div>
        )}
        {!product.inStock && (
          <span className="absolute left-2 top-2 rounded-full bg-gray-900/80 px-2 py-0.5 text-[11px] font-semibold text-white">
            {t("outOfStock")}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-2.5 sm:p-3">
        <h3 className="line-clamp-2 text-sm font-medium leading-snug text-gray-900">
          {name}
        </h3>
        <p className="text-xs text-gray-500">{product.unit}</p>

        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <span className="text-sm font-semibold text-gray-900">
            {formatRs(product.price)}
          </span>

          <button
            type="button"
            onClick={handleAdd}
            disabled={!product.inStock}
            aria-label={t("addToCart")}
            // 44px square: the minimum comfortable tap target. The icon stays
            // small so the price still dominates the row.
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white transition-colors disabled:cursor-not-allowed disabled:bg-gray-300 ${
              added ? "bg-emerald-700" : "bg-emerald-700 hover:bg-emerald-800"
            }`}
          >
            {added ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </Link>
  );
}
