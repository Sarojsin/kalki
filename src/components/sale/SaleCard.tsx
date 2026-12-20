"use client";

import { useCallback, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, Clock, Package, Plus } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatRs } from "@/lib/format";
import { imageSrc, THUMB_WIDTH } from "@/lib/images";
import {
  countdownParts,
  discountPercent,
  formatCountdown,
  saleEndMs,
  type StorefrontSale,
} from "@/lib/sale";

/**
 * One live sale product. Sale products live in their own collection and are
 * only sold from this card - there is no product page - so the card carries
 * everything: image, discount badge, original vs sale price, countdown and the
 * add button.
 *
 * Sized like the normal ProductCard (same grid columns, image ratio, type
 * scale and 44px round add button) so the sale shelf stays compact instead of
 * pushing the catalogue down the page. The countdown sits on the image as a
 * small pill rather than adding another row of text.
 */
export default function SaleCard({
  sale,
  now,
}: {
  sale: StorefrontSale;
  /** Shared clock from the section; 0 during SSR/hydration so markup matches. */
  now: number;
}) {
  const locale = useLocale();
  const common = useTranslations("common");
  const saleT = useTranslations("sale");
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const checkImageFailed = useCallback((node: HTMLImageElement | null) => {
    if (!node) return;
    if (node.complete) {
      if (node.naturalWidth === 0) setImageFailed(true);
      return;
    }
    node.addEventListener("error", () => setImageFailed(true), { once: true });
  }, []);

  const name =
    locale === "ne" && sale.name_ne ? sale.name_ne : sale.name_en;
  const percent = discountPercent(sale.originalPrice, sale.salePrice);
  const endsAt = saleEndMs(sale);
  const parts = countdownParts(endsAt, now);
  const expired = parts.expired;
  const disabled = !sale.inStock || expired;
  const src = imageSrc(sale.imageUrl, THUMB_WIDTH);

  function handleAdd() {
    if (disabled) return;
    addItem({
      productId: sale._id,
      kind: "sale",
      name_en: sale.name_en,
      name_ne: sale.name_ne || sale.name_en,
      unit: sale.unit,
      price: sale.salePrice,
      originalPrice: sale.originalPrice,
      saleEndsAt: sale.saleEndsAt,
      imageUrl: sale.imageUrl,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1200);
  }

  return (
    <article
      data-sale-card={sale._id}
      className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-rose-200 bg-white transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-white sm:aspect-square">
        {src && !imageFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={checkImageFailed}
            src={src}
            alt={`${name}${sale.unit ? ` (${sale.unit})` : ""} - Kalki Store`}
            width={400}
            height={400}
            className={`h-full w-full object-contain p-1 transition-transform duration-300 group-hover:scale-105 sm:p-2 ${
              !sale.inStock ? "opacity-50" : ""
            }`}
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-rose-50 via-white to-gray-50">
            <Package
              aria-hidden="true"
              className="h-5 w-5 text-rose-200 sm:h-7 sm:w-7"
            />
          </div>
        )}

        {percent > 0 && (
          <span className="absolute left-1 top-1 rounded-full bg-rose-600 px-1.5 py-0.5 text-[9px] font-bold leading-none text-white sm:left-2 sm:top-2 sm:px-2 sm:text-xs">
            {saleT("percentOff", { percent })}
          </span>
        )}

        {!sale.inStock && (
          <span className="absolute right-1 top-1 rounded-full bg-gray-900/80 px-1.5 py-0.5 text-[8px] font-semibold leading-none text-white sm:right-2 sm:top-2 sm:px-2 sm:text-[11px]">
            {saleT("soldOut")}
          </span>
        )}

        <span className="absolute bottom-1 left-1 inline-flex max-w-[calc(100%-0.5rem)] items-center gap-0.5 rounded-full bg-rose-600/95 px-1.5 py-0.5 text-[9px] font-semibold tabular-nums leading-none text-white sm:bottom-1.5 sm:left-1.5 sm:gap-1 sm:text-[10px]">
          <Clock aria-hidden="true" className="h-2.5 w-2.5 shrink-0" />
          <span className="truncate">
            {expired ? saleT("ended") : formatCountdown(parts)}
          </span>
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5 p-1.5 sm:gap-1 sm:p-3">
        <h3 className="line-clamp-2 min-w-0 text-[11px] font-medium leading-tight text-gray-900 sm:text-sm sm:leading-snug">
          {name}
        </h3>
        <p className="hidden truncate text-xs text-gray-500 sm:block">
          {sale.unit}
        </p>

        <div className="mt-auto flex items-center justify-between gap-1 pt-1 sm:gap-2 sm:pt-2">
          <div className="flex min-w-0 flex-col">
            <span className="whitespace-nowrap text-[11px] font-semibold tabular-nums leading-tight text-rose-700 sm:text-sm">
              {formatRs(sale.salePrice)}
            </span>
            {sale.originalPrice > sale.salePrice && (
              <span className="whitespace-nowrap text-[9px] tabular-nums leading-tight text-gray-400 line-through sm:text-[11px]">
                {formatRs(sale.originalPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={disabled}
            aria-label={common("addToCart")}
            // 44px square: the same minimum comfortable tap target as the
            // normal product cards. Icon-only so the price still dominates.
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white transition-colors disabled:cursor-not-allowed disabled:bg-gray-300 ${
              added ? "bg-emerald-700" : "bg-emerald-700 hover:bg-emerald-800"
            }`}
          >
            {added ? (
              <Check className="h-4 w-4" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
