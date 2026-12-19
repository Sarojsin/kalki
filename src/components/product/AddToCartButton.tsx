"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatRs } from "@/lib/format";
import type { ProductCardData } from "./ProductCard";

export default function AddToCartButton({
  product,
}: {
  product: ProductCardData;
}) {
  const locale = useLocale();
  const t = useTranslations("product");
  const { addItem } = useCart();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  function add() {
    addItem({
      productId: product._id,
      name_en: product.name_en,
      name_ne: product.name_ne || product.name_en,
      unit: product.unit,
      price: product.price,
      imageUrl: product.imageUrl,
      qty,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
  }

  if (!product.inStock) {
    return (
      <div className="rounded-lg bg-gray-100 px-4 py-3 text-center text-sm font-medium text-gray-500">
        {t("outOfStock")}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="flex items-center rounded-lg border border-gray-300">
          <button
            type="button"
            onClick={() => setQty((value) => Math.max(1, value - 1))}
            className="flex h-11 w-11 items-center justify-center text-gray-600 hover:bg-gray-100"
            aria-label={locale === "ne" ? "घटाउनुहोस्" : "Decrease"}
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="min-w-10 text-center text-sm font-medium">{qty}</span>
          <button
            type="button"
            onClick={() => setQty((value) => Math.min(99, value + 1))}
            className="flex h-11 w-11 items-center justify-center text-gray-600 hover:bg-gray-100"
            aria-label={locale === "ne" ? "बढाउनुहोस्" : "Increase"}
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <span className="text-sm text-gray-500">
          {formatRs(product.price * qty)}
        </span>
      </div>

      <button
        type="button"
        onClick={add}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-800"
      >
        <ShoppingCart className="h-4 w-4" />
        {added ? t("added") : t("addToCart")}
      </button>
    </div>
  );
}
