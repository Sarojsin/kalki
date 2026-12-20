"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Loader2, Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatRs } from "@/lib/format";
import { imageSrc, THUMB_WIDTH } from "@/lib/images";
import { isLpgProduct } from "@/lib/lpg";
import { useDeliveryQuote } from "@/hooks/useDeliveryQuote";
import DeliveryStatusButton from "@/components/delivery/DeliveryStatusButton";
import { LpgInlineNote } from "@/components/product/LpgNote";

export default function CartView() {
  const t = useTranslations("cart");
  const common = useTranslations("common");
  const saleT = useTranslations("sale");
  const locale = useLocale();
  const {
    items,
    itemsTotal,
    itemCount,
    updateQty,
    removeItem,
    clear,
    hydrated,
    saleNotice,
    dismissSaleNotice,
  } = useCart();
  // One note under the list is enough; repeating it on every gas row would
  // double the height of a cart that has two cylinders in it. Sale items are
  // separate offers and never carry the LPG exchange note.
  const hasLpg = items.some(
    (item) => item.kind !== "sale" && isLpgProduct(item)
  );
  // A saved pin lets the summary show the real fee before checkout - the same
  // calculation the checker and the checkout use.
  const { quote } = useDeliveryQuote(itemsTotal);

  if (!hydrated) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
        <p className="text-lg font-semibold text-gray-900">{t("empty")}</p>
        <p className="mt-1 text-sm text-gray-500">{t("emptyDescription")}</p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white hover:bg-emerald-800"
        >
          {t("continueShopping")}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {saleNotice > 0 && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          <p>{saleT("expiredNotice", { count: saleNotice })}</p>
          <button
            type="button"
            onClick={dismissSaleNotice}
            className="shrink-0 text-xs font-semibold underline hover:no-underline"
          >
            {common("close")}
          </button>
        </div>
      )}
      <div className="rounded-xl border border-gray-200 bg-white">
        <ul className="divide-y divide-gray-100">
          {items.map((item) => {
            const name =
              locale === "ne" && item.name_ne ? item.name_ne : item.name_en;

            return (
              <li key={item.productId} className="p-3 sm:p-4">
                {/* Row: thumb + details, with the stepper underneath on a phone.
                    Shrunk to 26px beside the name it cut the name to two words. */}
                <div className="flex gap-3 sm:gap-4">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-gray-100 bg-white sm:h-20 sm:w-20">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={imageSrc(item.imageUrl, THUMB_WIDTH)}
                        alt={item.name_en}
                        className="h-full w-full object-contain p-1"
                        loading="lazy"
                      />
                    ) : null}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-medium leading-snug text-gray-900">
                      {name}
                    </p>
                    <p className="mt-0.5 text-xs text-gray-500">{item.unit}</p>
                    <p className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm font-semibold text-gray-900">
                      {item.kind === "sale" && (
                        <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-700">
                          {saleT("tag")}
                        </span>
                      )}
                      <span>{formatRs(item.price)}</span>
                      {item.kind === "sale" &&
                        item.originalPrice &&
                        item.originalPrice > item.price && (
                          <span className="text-xs font-normal text-gray-400 line-through">
                            {formatRs(item.originalPrice)}
                          </span>
                        )}
                    </p>

                    {/* On wide screens the controls sit at the row's right edge. */}
                    <div className="mt-2 hidden items-center justify-end gap-2 sm:flex">
                      <Stepper
                        qty={item.qty}
                        onChange={(qty) => updateQty(item.productId, qty)}
                        decreaseLabel={common("decrease")}
                        increaseLabel={common("increase")}
                      />
                      <RemoveButton
                        onClick={() => removeItem(item.productId)}
                        label={common("remove")}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 sm:hidden">
                  <Stepper
                    qty={item.qty}
                    onChange={(qty) => updateQty(item.productId, qty)}
                    decreaseLabel={common("decrease")}
                    increaseLabel={common("increase")}
                  />
                  <RemoveButton
                    onClick={() => removeItem(item.productId)}
                    label={common("remove")}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-500">{t("itemsCount", { count: itemCount })}</span>
        <button
          type="button"
          onClick={clear}
          // Vertical padding grows the tap area to 40px without moving the text.
          className="inline-flex min-h-11 items-center text-xs font-medium text-gray-500 hover:text-red-600"
        >
          {t("clearCart")}
        </button>
      </div>

      {hasLpg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
          <LpgInlineNote text={t("lpgNote")} />
        </div>
      )}

      {/* The fee above is already the real number when a pin is saved; this row
          is for the customer who has not checked yet. */}
      <DeliveryStatusButton variant="panel" />

      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex items-center justify-between text-base font-bold text-gray-900">
          <span>{common("itemsTotal")}</span>
          <span>{formatRs(itemsTotal)}</span>
        </div>
        <p className="mt-1 text-xs text-gray-500">
          {common("deliveryFee")}:{" "}
          {quote?.withinRadius
            ? quote.freeDelivery
              ? common("free")
              : formatRs(quote.deliveryFee)
            : common("calculatedAtCheckout")}
        </p>

        <Link
          href="/checkout"
          className="mt-4 flex min-h-12 items-center justify-center rounded-lg bg-emerald-700 px-4 text-center text-sm font-semibold text-white hover:bg-emerald-800"
        >
          {t("checkoutButton")}
        </Link>
      </div>
    </div>
  );
}

function Stepper({
  qty,
  onChange,
  decreaseLabel,
  increaseLabel,
}: {
  qty: number;
  onChange: (qty: number) => void;
  decreaseLabel: string;
  increaseLabel: string;
}) {
  return (
    <div className="flex items-center rounded-lg border border-gray-300">
      <button
        type="button"
        onClick={() => onChange(qty - 1)}
        className="flex h-10 w-10 items-center justify-center text-gray-600 hover:bg-gray-100"
        aria-label={decreaseLabel}
      >
        <Minus className="h-4 w-4" />
      </button>
      <span className="min-w-8 text-center text-sm font-medium tabular-nums">{qty}</span>
      <button
        type="button"
        onClick={() => onChange(qty + 1)}
        className="flex h-10 w-10 items-center justify-center text-gray-600 hover:bg-gray-100"
        aria-label={increaseLabel}
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

function RemoveButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-11 items-center gap-1 text-xs text-gray-500 hover:text-red-600"
    >
      <Trash2 className="h-4 w-4" />
      {label}
    </button>
  );
}
