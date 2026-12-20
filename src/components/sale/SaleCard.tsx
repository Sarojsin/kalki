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
  const productT = useTranslations("product");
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
      className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-rose-200 bg-white shadow-sm"
    >
      <div className="relative aspect-square w-full overflow-hidden bg-white">
        {src && !imageFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={checkImageFailed}
            src={src}
            alt={`${name}${sale.unit ? ` (${sale.unit})` : ""} - Kalki Store`}
            width={400}
            height={400}
            className={`h-full w-full object-contain p-1.5 sm:p-2 ${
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
          <span className="absolute left-1 top-1 rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white sm:left-2 sm:top-2 sm:px-2 sm:text-xs">
            {saleT("percentOff", { percent })}
          </span>
        )}

        {!sale.inStock && (
          <span className="absolute right-1 top-1 rounded-full bg-gray-900/80 px-1.5 py-0.5 text-[9px] font-semibold leading-none text-white sm:right-2 sm:top-2 sm:px-2 sm:text-[11px]">
            {saleT("soldOut")}
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1 p-2 sm:p-3">
        <h3 className="line-clamp-2 min-w-0 text-xs font-medium leading-tight text-gray-900 sm:text-sm sm:leading-snug">
          {name}
        </h3>
        <p className="truncate text-[10px] leading-tight text-gray-500 sm:text-xs">
          {sale.unit}
        </p>

        <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0">
          <span className="text-sm font-bold tabular-nums text-rose-700 sm:text-base">
            {formatRs(sale.salePrice)}
          </span>
          {sale.originalPrice > sale.salePrice && (
            <span className="text-[11px] tabular-nums text-gray-400 line-through sm:text-xs">
              {formatRs(sale.originalPrice)}
            </span>
          )}
        </div>

        <p className="inline-flex w-fit max-w-full items-center gap-1 rounded-full bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums leading-none text-rose-700 sm:text-[11px]">
          <Clock aria-hidden="true" className="h-2.5 w-2.5 shrink-0 sm:h-3 sm:w-3" />
          <span className="truncate">
            {expired ? saleT("ended") : formatCountdown(parts)}
          </span>
        </p>

        <button
          type="button"
          onClick={handleAdd}
          disabled={disabled}
          aria-label={common("addToCart")}
          className={`mt-auto flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:bg-gray-300 sm:text-sm ${
            added ? "bg-emerald-700" : "bg-emerald-700 hover:bg-emerald-800"
          }`}
        >
          {added ? (
            <Check className="h-4 w-4 shrink-0" />
          ) : (
            <Plus className="h-4 w-4 shrink-0" />
          )}
          <span className="truncate">
            {added ? productT("added") : common("addToCart")}
          </span>
        </button>
      </div>
    </article>
  );
}
