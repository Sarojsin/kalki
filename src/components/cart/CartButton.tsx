"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ShoppingCart } from "lucide-react";
import { useCart } from "@/context/CartContext";

export default function CartButton() {
  const { itemCount } = useCart();
  const t = useTranslations("nav");

  return (
    <Link
      href="/cart"
      className="relative flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
    >
      <ShoppingCart className="h-4 w-4" />
      {t("cart")}
      {itemCount > 0 && (
        <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-semibold text-white">
          {itemCount}
        </span>
      )}
    </Link>
  );
}
