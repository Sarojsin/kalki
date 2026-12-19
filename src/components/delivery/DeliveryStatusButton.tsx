"use client";

import { useTranslations } from "next-intl";
import {
  CheckCircle2,
  ChevronRight,
  MapPin,
  XCircle,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useDeliveryQuote } from "@/hooks/useDeliveryQuote";
import { useDeliveryDialog } from "./DeliveryDialogProvider";

/**
 * "Do we deliver to you?" as a button that opens the delivery dialog.
 *
 * It shows the answer once a pin is saved (a green check with the distance, or
 * a red cross when the address is outside the radius), so a returning customer
 * reads the status without opening anything. The radius and fee come from the
 * live store config, so changing delivery pricing in admin changes this.
 */
export default function DeliveryStatusButton({
  variant,
}: {
  /** `pill` in the desktop bar, `icon` on smaller bars, `drawer` in the
   *  phone menu, `panel` as a row on the product page and in the cart. */
  variant: "pill" | "icon" | "drawer" | "panel";
}) {
  const t = useTranslations("deliveryCheck");
  const { itemsTotal } = useCart();
  const { quote } = useDeliveryQuote(itemsTotal);
  const { open } = useDeliveryDialog();

  const known = quote !== null;
  const inside = Boolean(quote?.withinRadius);
  const text = known
    ? inside
      ? t("statusYes", { km: quote!.distanceKm.toFixed(1) })
      : t("statusNo")
    : t("title");

  const tone = !known
    ? "border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50"
    : inside
      ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
      : "border-red-200 bg-red-50 text-red-700 hover:bg-red-100";

  const Icon = !known ? MapPin : inside ? CheckCircle2 : XCircle;

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={open}
        aria-label={text}
        title={text}
        aria-haspopup="dialog"
        className={`flex h-11 w-11 items-center justify-center rounded-full border ${tone}`}
      >
        <Icon className="h-5 w-5" />
      </button>
    );
  }

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        className={`flex h-11 items-center gap-1.5 rounded-full border px-3 text-xs font-medium ${tone}`}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span className="whitespace-nowrap">{text}</span>
      </button>
    );
  }

  if (variant === "drawer") {
    return (
      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium text-gray-700 hover:bg-gray-100"
      >
        <Icon
          className={`h-4 w-4 shrink-0 ${
            !known ? "text-gray-700" : inside ? "text-emerald-700" : "text-red-600"
          }`}
        />
        <span className="min-w-0 flex-1">{text}</span>
        <ChevronRight className="h-4 w-4 shrink-0 text-gray-400" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={open}
      aria-haspopup="dialog"
      className={`flex min-h-12 w-full items-center gap-2 rounded-xl border px-3 text-left text-xs font-medium sm:text-sm ${tone}`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="min-w-0 flex-1">{text}</span>
      <ChevronRight className="h-4 w-4 shrink-0 opacity-60" />
    </button>
  );
}
