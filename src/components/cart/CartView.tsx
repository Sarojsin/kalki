"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Loader2, Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatRs } from "@/lib/format";

export default function CartView() {
  const t = useTranslations("cart");
  const common = useTranslations("common");
  const { items, itemsTotal, itemCount, updateQty, removeItem, clear, hydrated } =
    useCart();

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
          className="mt-6 inline-block rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700"
        >
          {t("continueShopping")}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-gray-200 bg-white">
        <ul className="divide-y divide-gray-100">
          {items.map((item) => (
            <li key={item.productId} className="flex gap-4 p-4">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                {item.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.imageUrl}
                    alt={item.name_en}
                    className="h-full w-full object-cover"
                  />
                ) : null}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-gray-900">
                  {item.name_en}
                </p>
                <p className="text-xs text-gray-500">{item.unit}</p>
                <p className="mt-1 text-sm font-semibold text-gray-900">
                  {formatRs(item.price)}
                </p>
              </div>

              <div className="flex flex-col items-end justify-between">
                <div className="flex items-center rounded-lg border border-gray-300">
                  <button
                    type="button"
                    onClick={() => updateQty(item.productId, item.qty - 1)}
                    className="p-1.5 text-gray-600 hover:bg-gray-100"
                    aria-label="Decrease"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-8 text-center text-sm font-medium">
                    {item.qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQty(item.productId, item.qty + 1)}
                    className="p-1.5 text-gray-600 hover:bg-gray-100"
                    aria-label="Increase"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => removeItem(item.productId)}
                  className="mt-2 flex items-center gap-1 text-xs text-gray-400 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {common("remove")}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-500">{t("itemsCount", { count: itemCount })}</span>
        <button
          type="button"
          onClick={clear}
          className="text-xs font-medium text-gray-500 hover:text-red-600"
        >
          {t("clearCart")}
        </button>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex items-center justify-between text-base font-bold text-gray-900">
          <span>{common("itemsTotal")}</span>
          <span>{formatRs(itemsTotal)}</span>
        </div>
        <p className="mt-1 text-xs text-gray-500">
          {common("deliveryFee")}: {common("calculatedAtCheckout")}
        </p>

        <Link
          href="/checkout"
          className="mt-4 block rounded-lg bg-emerald-600 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-emerald-700"
        >
          {t("checkoutButton")}
        </Link>
      </div>
    </div>
  );
}
