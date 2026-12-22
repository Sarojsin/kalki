"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { AlertCircle, Loader2, MapPin, Store } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { calculateDelivery, type DeliverySettings } from "@/lib/distance";
import { formatRs } from "@/lib/format";
import { savePin, useSavedPin } from "@/lib/savedPin";
import {
  clearCustomer,
  readSavedCustomer,
  saveCustomer,
  useSavedCustomer,
} from "@/lib/savedCustomer";

const LocationPicker = dynamic(
  () => import("@/components/map/LocationPicker"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[300px] w-full items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-sm text-gray-500">
        Loading map…
      </div>
    ),
  }
);

interface StoreHours {
  timezone: string;
  days: Record<
    string,
    { open: string; close: string; closed: boolean }
  >;
}

interface StoreConfig {
  store: { lat: number; lng: number };
  delivery: DeliverySettings & {
    manuallyClosed: boolean;
    storeHours: StoreHours;
  };
  payment: { codEnabled: boolean; qrAvailable: boolean };
  storeOpen: {
    open: boolean;
    reason?: string;
    opensAt?: string;
    closesAt?: string;
  };
}

const PHONE_PATTERN = /^(?:\+?977[\s-]?)?(?:9[6-9]\d{8})$/;

function normalisePhone(value: string) {
  return value.replace(/[\s-]/g, "");
}

export default function CheckoutForm() {
  const t = useTranslations("checkout");
  const common = useTranslations("common");
  const saleT = useTranslations("sale");
  const { items, itemsTotal, hydrated, clear } = useCart();
  const router = useRouter();
  // The pin confirmed on the home page or in the cart arrives here already set,
  // so a returning customer does not have to drop it again.
  const savedPin = useSavedPin();
  // Filled in after the last successful order on this device, so a repeat
  // customer only has to tap "Place order".
  const savedCustomer = useSavedCustomer();

  const [config, setConfig] = useState<StoreConfig | null>(null);
  const [configError, setConfigError] = useState(false);
  const [locationOverride, setLocationOverride] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  // Seeded once from storage. `readSavedCustomer` returns null on the server,
  // and the form itself only renders after the cart has hydrated, so these
  // values never reach the server HTML.
  const [name, setName] = useState(() => readSavedCustomer()?.name ?? "");
  const [phone, setPhone] = useState(() => readSavedCustomer()?.phone ?? "");
  const [address, setAddress] = useState(
    () => readSavedCustomer()?.address ?? ""
  );
  const [note, setNote] = useState(() => readSavedCustomer()?.note ?? "");
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "qr">("cod");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const idempotencyKey = useRef<string>("");

  useEffect(() => {
    idempotencyKey.current =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `k-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }, []);

  const hasConfigRef = useRef(false);

  const loadConfig = useCallback(async () => {
    try {
      const response = await fetch("/api/store-config", { cache: "no-store" });
      if (!response.ok) throw new Error("config");
      const data: StoreConfig = await response.json();
      hasConfigRef.current = true;
      setConfig(data);
      setConfigError(false);
      if (!data.payment.codEnabled && data.payment.qrAvailable) {
        setPaymentMethod((current) => (current === "cod" ? "qr" : current));
      }
    } catch {
      // Keep the last good config if we already have one; only show the error
      // state when nothing has loaded yet.
      if (!hasConfigRef.current) setConfigError(true);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/store-config", { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("config");
        return response.json();
      })
      .then((data: StoreConfig) => {
        if (cancelled) return;
        hasConfigRef.current = true;
        setConfig(data);
        setConfigError(false);
        if (!data.payment.codEnabled && data.payment.qrAvailable) {
          setPaymentMethod((current) => (current === "cod" ? "qr" : current));
        }
      })
      .catch(() => {
        if (!cancelled && !hasConfigRef.current) setConfigError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Re-read the live radius/fees when the customer returns to this tab, so a
  // stale fee is never shown. The server still recomputes on submit.
  useEffect(() => {
    function refreshIfVisible() {
      if (document.visibilityState === "visible") void loadConfig();
    }
    window.addEventListener("focus", refreshIfVisible);
    document.addEventListener("visibilitychange", refreshIfVisible);
    return () => {
      window.removeEventListener("focus", refreshIfVisible);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [loadConfig]);

  // The saved pin is the starting point; once the customer moves the pin,
  // `location` takes over. Deriving it avoids an effect that syncs state.
  const location = locationOverride ?? savedPin;

  const handleLocation = useCallback(
    (next: { lat: number; lng: number } | null) => {
      setLocationOverride(next);
      // Checkout is the moment the address is confirmed, so keep it for next time.
      if (next) savePin(next.lat, next.lng);
    },
    []
  );

  const delivery = useMemo(() => {
    if (!config || !location) return null;
    return calculateDelivery(
      location.lat,
      location.lng,
      itemsTotal,
      config.delivery,
      config.store.lat,
      config.store.lng
    );
  }, [config, location, itemsTotal]);

  const grandTotal = delivery ? delivery.total : itemsTotal;
  const storeClosed = config ? !config.storeOpen.open : false;
  const outsideArea = delivery ? !delivery.withinRadius : false;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");

    if (!location) {
      setError(t("locationRequired"));
      return;
    }
    if (name.trim().length < 2) {
      setError(t("nameRequired"));
      return;
    }
    if (!PHONE_PATTERN.test(normalisePhone(phone))) {
      setError(t("phoneInvalid"));
      return;
    }
    if (address.trim().length < 3) {
      setError(t("addressRequired"));
      return;
    }
    if (storeClosed) {
      setError(t("storeClosed"));
      return;
    }
    if (outsideArea) {
      setError(t("outsideArea"));
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: {
            name: name.trim(),
            phone: normalisePhone(phone),
            address: address.trim(),
            note: note.trim(),
          },
          items: items.map((item) => ({
            productId: item.productId,
            qty: item.qty,
            kind: item.kind === "sale" ? "sale" : "product",
          })),
          location,
          paymentMethod,
          idempotencyKey: idempotencyKey.current || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || t("orderFailed"));
        setSubmitting(false);
        return;
      }

      // Keep the access token on this device so the customer can reopen the
      // order link without hunting through their history.
      try {
        window.localStorage.setItem(
          `kalki_order_token:${data.orderId}`,
          data.token
        );
      } catch {
        // Storage may be disabled; the URL still works.
      }

      // Remember the confirmed details so the next order is prefilled.
      saveCustomer({
        name: name.trim(),
        phone: normalisePhone(phone),
        address: address.trim(),
        note: note.trim(),
      });

      clear();

      const path =
        paymentMethod === "qr"
          ? `/pay/${data.orderId}?t=${encodeURIComponent(data.token)}`
          : `/order/${data.orderId}?t=${encodeURIComponent(data.token)}`;

      router.push(path);
    } catch {
      setError(t("orderFailed"));
      setSubmitting(false);
    }
  }

  if (!hydrated) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-xl font-bold text-gray-900">{common("cart")}</h1>
        <p className="mt-2 text-sm text-gray-500">{t("emptyCart")}</p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-800"
        >
          {t("continueShopping")}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {storeClosed && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <Store className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">{common("storeClosedTitle")}</p>
            <p>{common("storeClosedBody")}</p>
            {config?.storeOpen.opensAt && (
              <p className="mt-1 text-xs">
                {common("storeOpensAt", { time: config.storeOpen.opensAt })}
              </p>
            )}
          </div>
        </div>
      )}

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-gray-900">
          <MapPin className="h-4 w-4 text-emerald-600" />
          {t("deliveryLocation")}
        </h2>
        {config ? (
          <LocationPicker
            initialLat={config.store.lat}
            initialLng={config.store.lng}
            initialPosition={savedPin}
            onLocationChange={handleLocation}
          />
        ) : (
          <div className="flex h-[300px] items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-sm text-gray-500">
            {configError ? t("orderFailed") : common("loading")}
          </div>
        )}

        {delivery && (
          <p
            className={`mt-2 text-xs font-medium ${
              outsideArea ? "text-red-600" : "text-gray-600"
            }`}
          >
            {outsideArea
              ? t("outsideArea")
              : t("distance", { km: delivery.distanceKm.toFixed(1) })}
          </p>
        )}
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-3 text-base font-bold text-gray-900">
          {t("customerDetails")}
        </h2>
        {savedCustomer && (
          <p className="mb-3 text-xs text-gray-500">
            {t("detailsRemembered")}{" "}
            <button
              type="button"
              onClick={() => {
                clearCustomer();
                setName("");
                setPhone("");
                setAddress("");
                setNote("");
              }}
              className="font-medium text-emerald-700 underline"
            >
              {t("clearDetails")}
            </button>
          </p>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">
              {t("customerName")}
            </span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={80}
              autoComplete="name"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">
              {t("customerPhone")}
            </span>
            <input
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              required
              inputMode="tel"
              autoComplete="tel"
              placeholder="98XXXXXXXX"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            <span className="mt-1 block text-xs text-gray-500">
              {t("customerPhoneHint")}
            </span>
          </label>
        </div>

        <label className="mt-4 block">
          <span className="mb-1 block text-sm font-medium text-gray-700">
            {t("addressLabel")}
          </span>
          <input
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            required
            maxLength={200}
            autoComplete="street-address"
            placeholder={t("addressPlaceholder")}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </label>

        <label className="mt-4 block">
          <span className="mb-1 block text-sm font-medium text-gray-700">
            {t("customerNote")}
          </span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={2}
            maxLength={500}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </label>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-3 text-base font-bold text-gray-900">
          {t("paymentMethod")}
        </h2>
        <div className="space-y-2">
          <label
            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${
              paymentMethod === "cod"
                ? "border-emerald-500 bg-emerald-50"
                : "border-gray-200"
            } ${!config?.payment.codEnabled ? "cursor-not-allowed opacity-50" : ""}`}
          >
            <input
              type="radio"
              name="payment"
              value="cod"
              checked={paymentMethod === "cod"}
              onChange={() => setPaymentMethod("cod")}
              disabled={!config?.payment.codEnabled}
              className="mt-1 accent-emerald-600"
            />
            <span>
              <span className="block text-sm font-semibold text-gray-900">
                {common("cashOnDelivery")}
              </span>
              <span className="block text-xs text-gray-500">
                {t("codDescription")}
              </span>
            </span>
          </label>

          <label
            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${
              paymentMethod === "qr"
                ? "border-emerald-500 bg-emerald-50"
                : "border-gray-200"
            } ${!config?.payment.qrAvailable ? "cursor-not-allowed opacity-50" : ""}`}
          >
            <input
              type="radio"
              name="payment"
              value="qr"
              checked={paymentMethod === "qr"}
              onChange={() => setPaymentMethod("qr")}
              disabled={!config?.payment.qrAvailable}
              className="mt-1 accent-emerald-600"
            />
            <span>
              <span className="block text-sm font-semibold text-gray-900">
                {common("qrPayment")}
              </span>
              <span className="block text-xs text-gray-500">
                {t("qrDescription")}
              </span>
            </span>
          </label>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-3 text-base font-bold text-gray-900">
          {t("orderSummary")}
        </h2>
        <ul className="divide-y divide-gray-100">
          {items.map((item) => (
            <li
              key={item.productId}
              className="flex items-center justify-between gap-3 py-2 text-sm"
            >
              <span className="min-w-0 break-words text-gray-700">
                {item.name_en} × {item.qty}
                {item.kind === "sale" && (
                  <span className="ml-1.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-700">
                    {saleT("tag")}
                  </span>
                )}
              </span>
              <span className="flex shrink-0 items-baseline gap-1.5">
                {item.kind === "sale" &&
                  item.originalPrice &&
                  item.originalPrice > item.price && (
                    <span className="text-xs text-gray-400 line-through">
                      {formatRs(item.originalPrice * item.qty)}
                    </span>
                  )}
                <span className="font-medium text-gray-900">
                  {formatRs(item.lineTotal)}
                </span>
              </span>
            </li>
          ))}
        </ul>

        <dl className="mt-3 space-y-1.5 border-t border-gray-100 pt-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-500">{common("itemsTotal")}</dt>
            <dd className="text-gray-900">{formatRs(itemsTotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">{common("deliveryFee")}</dt>
            <dd className="text-gray-900">
              {delivery
                ? delivery.freeDelivery
                  ? common("free")
                  : formatRs(delivery.deliveryFee)
                : t("calculating")}
            </dd>
          </div>
          <div className="flex justify-between border-t border-gray-100 pt-2 text-base font-bold">
            <dt>{common("grandTotal")}</dt>
            <dd>{formatRs(grandTotal)}</dd>
          </div>
        </dl>

        {delivery?.freeDelivery && (
          <p className="mt-2 text-xs font-medium text-emerald-700">
            {t("freeDeliveryNote")}
          </p>
        )}
        <p className="mt-2 text-xs text-gray-500">{t("deliveryFeeInfo")}</p>
      </section>

      {error && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting || storeClosed || outsideArea || !config}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        {submitting ? t("placingOrder") : t("placeOrderButton")}
      </button>
    </form>
  );
}
