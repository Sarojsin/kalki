"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import {
  CheckCircle2,
  Loader2,
  LocateFixed,
  MapPin,
  XCircle,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatRs } from "@/lib/format";
import { clearPin, savePin, useSavedPin } from "@/lib/savedPin";
import { useDeliveryQuote } from "@/hooks/useDeliveryQuote";

// Leaflet is ~150 KB and cannot render on the server. Loading it only when the
// customer asks to choose a spot keeps the home page light.
const LocationPicker = dynamic(
  () => import("@/components/map/LocationPicker"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-64 w-full items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-sm text-gray-500">
        Loading map…
      </div>
    ),
  }
);

/**
 * "Do we deliver to you?" - the answer is computed from the same settings and
 * the same `calculateDelivery` the checkout uses, so the number shown here can
 * never disagree with the fee charged later.
 *
 * The pin is remembered (see `savedPin`), so checking on the home page saves the
 * customer from dropping it again at checkout.
 */
export default function DeliveryCheck({
  variant = "card",
}: {
  /** `card` is the home-page panel; `inline` sits beside cart / add to cart. */
  variant?: "card" | "inline";
}) {
  const t = useTranslations("deliveryCheck");
  const { itemsTotal } = useCart();
  const savedPin = useSavedPin();
  const { config, quote } = useDeliveryQuote(itemsTotal);

  const [locating, setLocating] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [error, setError] = useState("");

  const useMyLocation = useCallback(() => {
    setError("");
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setError(t("locationError"));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        savePin(position.coords.latitude, position.coords.longitude);
        setLocating(false);
      },
      () => {
        setLocating(false);
        setError(t("locationError"));
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 }
    );
  }, [t]);

  const handleMapPin = useCallback(
    (next: { lat: number; lng: number } | null) => {
      // The picker reports null while it has no pin; that must not erase a pin
      // the customer already confirmed.
      if (!next) return;
      setError("");
      savePin(next.lat, next.lng);
    },
    []
  );

  const isCard = variant === "card";

  return (
    <div
      className={
        isCard
          ? "rounded-xl border border-emerald-200 bg-white p-4 sm:p-5"
          : "rounded-xl border border-gray-200 bg-white p-3 sm:p-4"
      }
    >
      <div className="flex items-start justify-between gap-2">
        <h2
          className={`flex items-center gap-2 font-bold text-gray-900 ${
            isCard ? "text-base" : "text-sm"
          }`}
        >
          <MapPin className="h-4 w-4 shrink-0 text-emerald-600" />
          {t("title")}
        </h2>
        {savedPin && (
          // Small and unobtrusive: clearing the pin is rare, but a wrong saved
          // pin would otherwise follow the customer to every page.
          <button
            type="button"
            onClick={clearPin}
            className="inline-flex min-h-11 items-center text-xs font-medium text-gray-400 hover:text-red-600"
          >
            {t("clear")}
          </button>
        )}
      </div>

      {isCard && (
        <p className="mt-1 text-xs leading-relaxed text-gray-600 sm:text-sm">
          {config
            ? t("subtitle", { radius: config.delivery.maxRadiusKm })
            : t("subtitleGeneric")}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-70 sm:text-sm"
        >
          {locating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LocateFixed className="h-4 w-4" />
          )}
          {locating ? t("locating") : t("useLocation")}
        </button>
        <button
          type="button"
          onClick={() => setShowMap((open) => !open)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 text-xs font-medium text-emerald-800 hover:border-emerald-400 hover:bg-emerald-50 sm:text-sm"
        >
          <MapPin className="h-4 w-4" />
          {showMap ? t("hideMap") : t("chooseOnMap")}
        </button>
      </div>

      {showMap && config && (
        <div className="mt-3">
          <LocationPicker
            initialLat={savedPin?.lat ?? config.store.lat}
            initialLng={savedPin?.lng ?? config.store.lng}
            initialPosition={savedPin ?? null}
            onLocationChange={handleMapPin}
          />
        </div>
      )}

      {error && (
        <p className="mt-2 text-xs text-red-600" role="alert">
          {error}
        </p>
      )}

      {quote && (
        <div
          className={`mt-3 rounded-lg p-3 text-xs sm:text-sm ${
            quote.withinRadius
              ? "bg-emerald-50 text-emerald-900"
              : "bg-red-50 text-red-800"
          }`}
          // Announced when the answer changes, so a screen-reader user hears the
          // result without hunting for it.
          role="status"
          aria-live="polite"
        >
          <p className="flex items-start gap-1.5 font-semibold">
            {quote.withinRadius ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            {quote.withinRadius ? t("yes") : t("no")}
          </p>
          <p className="mt-1 pl-[22px] leading-relaxed">
            {quote.withinRadius
              ? quote.freeDelivery
                ? t("detailFree", { km: quote.distanceKm.toFixed(1) })
                : config?.delivery.freeDeliveryAbove !== null
                  ? t("detailFeeFreeAbove", {
                      km: quote.distanceKm.toFixed(1),
                      fee: formatRs(quote.deliveryFee),
                      amount: formatRs(config!.delivery.freeDeliveryAbove!),
                    })
                  : t("detailFee", {
                      km: quote.distanceKm.toFixed(1),
                      fee: formatRs(quote.deliveryFee),
                    })
              : t("detailOutside", {
                  km: quote.distanceKm.toFixed(1),
                  radius: config?.delivery.maxRadiusKm ?? 0,
                })}
          </p>
          {isCard && (
            <p className="mt-1 pl-[22px] text-[11px] opacity-70">
              {t("savedHint")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
