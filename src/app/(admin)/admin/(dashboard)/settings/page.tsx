"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BellRing,
  Clock,
  CreditCard,
  MapPin,
  Plus,
  Store,
  Trash2,
  UserRound,
} from "lucide-react";
import ImageUploadField from "@/components/admin/ImageUploadField";
import {
  MAX_DELIVERY_TIERS,
  duplicateTierDistance,
  nextTierDistance,
  sortTiers,
  validateDeliveryPricing,
} from "@/lib/deliveryForm";

type Day = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

interface DayHours {
  open: string;
  close: string;
  closed: boolean;
}

interface DeliverySettings {
  maxRadiusKm: number;
  tiers: { upToKm: number; fee: number }[];
  freeDeliveryAbove: number | null;
  storeLat: number | null;
  storeLng: number | null;
  manuallyClosed: boolean;
  storeHours: { timezone: string; days: Record<Day, DayHours> };
}

interface PaymentQr {
  label_en: string;
  label_ne: string;
  imageUrl: string;
  accountDetails: string;
  active: boolean;
  sortOrder: number;
}

interface PaymentSettings {
  codEnabled: boolean;
  paymentQrs: PaymentQr[];
}

interface NotificationSettings {
  ownerAlertEmail: string;
  telegramEnabled: boolean;
  developerTelegramEnabled: boolean;
  developerTelegramChatId: string;
  ownerTelegramChatId: string;
  telegramBotToken: string;
  telegramBotTokenConfigured: boolean;
  telegramBotTokenSource: "settings" | "env" | "none";
  deliveryTelegramEnabled: boolean;
  deliveryTelegramChatId: string;
  emailEnabled: boolean;
}

interface StoreProfile {
  shopName: string;
  phone: string;
  email: string;
  address: string;
  panVat: string;
  whatsapp: string;
  telegram: string;
  googleMapsUrl: string;
  facebookUrl: string;
  instagramUrl: string;
}

interface DeveloperProfile {
  name: string;
  role: string;
  bio: string;
  bio_ne: string;
  photoUrl: string;
  location: string;
  email: string;
  phone: string;
  website: string;
  github: string;
  linkedin: string;
  facebook: string;
  instagram: string;
}

const DAYS: { key: Day; label: string }[] = [
  { key: "mon", label: "Monday" },
  { key: "tue", label: "Tuesday" },
  { key: "wed", label: "Wednesday" },
  { key: "thu", label: "Thursday" },
  { key: "fri", label: "Friday" },
  { key: "sat", label: "Saturday" },
  { key: "sun", label: "Sunday" },
];

const EMPTY_QR: PaymentQr = {
  label_en: "",
  label_ne: "",
  imageUrl: "",
  accountDetails: "",
  active: true,
  sortOrder: 0,
};

type DeveloperFieldKey = Exclude<keyof DeveloperProfile, "photoUrl">;

const DEVELOPER_FIELDS: {
  key: DeveloperFieldKey;
  label: string;
  placeholder?: string;
  type?: string;
  full?: boolean;
  textarea?: boolean;
}[] = [
  { key: "name", label: "Full name" },
  { key: "role", label: "Role / title", placeholder: "e.g. Full-stack developer" },
  { key: "location", label: "Location", placeholder: "e.g. Kathmandu, Nepal" },
  { key: "email", label: "Public email", type: "email" },
  { key: "phone", label: "Phone / WhatsApp", type: "tel" },
  { key: "website", label: "Website", type: "url", placeholder: "https://..." },
  { key: "github", label: "GitHub", type: "url", placeholder: "https://github.com/..." },
  { key: "linkedin", label: "LinkedIn", type: "url", placeholder: "https://www.linkedin.com/..." },
  { key: "facebook", label: "Facebook", type: "url", placeholder: "https://www.facebook.com/..." },
  { key: "instagram", label: "Instagram", type: "url", placeholder: "https://www.instagram.com/..." },
  { key: "bio", label: "Bio (English)", full: true, textarea: true },
  { key: "bio_ne", label: "Bio (Nepali)", full: true, textarea: true },
];

export default function SettingsPage() {
  const [delivery, setDelivery] = useState<DeliverySettings | null>(null);
  const [payment, setPayment] = useState<PaymentSettings | null>(null);
  const [notifications, setNotifications] =
    useState<NotificationSettings | null>(null);
  const [profile, setProfile] = useState<StoreProfile | null>(null);
  const [developer, setDeveloper] = useState<DeveloperProfile | null>(null);

  const [saving, setSaving] = useState("");
  // Keyed by the section that was saved so the result appears next to the
  // button that was clicked (delivery sections) or in the page banner.
  const [feedback, setFeedback] = useState<{
    section: string;
    text: string;
    ok: boolean;
  } | null>(null);
  const [testResult, setTestResult] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const [
      deliveryResponse,
      paymentResponse,
      notificationsResponse,
      profileResponse,
      developerResponse,
      configResponse,
    ] = await Promise.all([
      fetch("/api/delivery-settings"),
      fetch("/api/payment-settings"),
      fetch("/api/admin/notification-settings"),
      fetch("/api/admin/store-profile"),
      fetch("/api/admin/developer-profile"),
      fetch("/api/store-config"),
    ]);

    if (deliveryResponse.ok) {
      const loaded = await deliveryResponse.json();
      // No saved coordinates yet: show the ones actually in use (the server
      // default), so the field never looks empty while a location is live.
      if (loaded.storeLat == null && configResponse.ok) {
        const config = await configResponse.json();
        loaded.storeLat = config.store.lat;
        loaded.storeLng = config.store.lng;
      }
      loaded.tiers = sortTiers(loaded.tiers ?? []);
      setDelivery(loaded);
    }
    if (paymentResponse.ok) setPayment(await paymentResponse.json());
    if (notificationsResponse.ok)
      setNotifications(await notificationsResponse.json());
    if (profileResponse.ok) setProfile(await profileResponse.json());
    if (developerResponse.ok) setDeveloper(await developerResponse.json());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function save(
    name: string,
    url: string,
    body: unknown
  ): Promise<boolean> {
    setSaving(name);
    setFeedback(null);
    try {
      const response = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => ({}));
      const ok = response.ok;
      setFeedback({
        section: name,
        ok,
        text: ok ? "Saved." : data.error || "Could not save the settings",
      });
      return ok;
    } catch {
      setFeedback({
        section: name,
        ok: false,
        text: "Could not save the settings",
      });
      return false;
    } finally {
      setSaving("");
    }
  }

  /**
   * Store hours and delivery pricing are stored in the same settings document,
   * so both buttons validate the whole pricing draft and send it together -
   * only the button label and the inline feedback differ.
   */
  async function saveDeliverySection(
    section: "hours" | "pricing",
    deliveryValue: DeliverySettings
  ): Promise<boolean> {
    const problem = validateDeliveryPricing(deliveryValue);
    if (problem) {
      setFeedback({
        section,
        ok: false,
        text:
          section === "hours"
            ? `Delivery pricing: ${problem}`
            : problem,
      });
      return false;
    }
    const payload = {
      ...deliveryValue,
      tiers: sortTiers(deliveryValue.tiers),
    };
    const ok = await save(section, "/api/delivery-settings", payload);
    if (ok) setDelivery(payload);
    return ok;
  }

  async function test(
    channel:
      | "telegram_developer"
      | "telegram_owner"
      | "telegram_delivery"
      | "email"
  ) {
    setTestResult((current) => ({ ...current, [channel]: "Testing…" }));
    try {
      const response = await fetch("/api/admin/notification-settings/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel }),
      });
      const data = await response.json();
      setTestResult((current) => ({
        ...current,
        [channel]: `${data.status}${
          data.error ? ` — ${data.error}` : ""
        }`,
      }));
    } catch {
      setTestResult((current) => ({ ...current, [channel]: "Failed" }));
    }
  }

  if (!delivery || !payment || !notifications || !profile) {
    return <p className="text-sm text-gray-500">Loading settings…</p>;
  }

  // Drop only rows the admin added and left completely blank. Anything with a
  // label or image is kept so the server can return a precise validation error
  // instead of the row silently disappearing on save.
  const activeQrs = payment.paymentQrs.filter(
    (qr) => qr.label_en.trim() || qr.imageUrl.trim()
  );

  function feedbackBox(section: string) {
    if (!feedback || feedback.section !== section) return null;
    return (
      <p
        role={feedback.ok ? "status" : "alert"}
        className={`mt-3 rounded-lg px-3 py-2 text-sm ${
          feedback.ok
            ? "bg-emerald-50 text-emerald-800"
            : "bg-red-50 text-red-700"
        }`}
      >
        {feedback.text}
      </p>
    );
  }

  const duplicateTier = duplicateTierDistance(delivery.tiers);
  const sortedTiers = sortTiers(delivery.tiers);
  const lastTier = sortedTiers[sortedTiers.length - 1];
  const uncoveredRadius =
    lastTier &&
    Number.isFinite(delivery.maxRadiusKm) &&
    lastTier.upToKm < delivery.maxRadiusKm
      ? delivery.maxRadiusKm
      : null;
  const nextDistance = nextTierDistance(
    delivery.tiers,
    delivery.maxRadiusKm
  );

  function raiseLastTierToMax() {
    if (!delivery) return;
    const tiers = delivery.tiers.map((tier) => ({ ...tier }));
    let maxIndex = 0;
    for (let i = 1; i < tiers.length; i += 1) {
      if (tiers[i]!.upToKm > tiers[maxIndex]!.upToKm) maxIndex = i;
    }
    if (tiers.length === 0) return;
    tiers[maxIndex] = { ...tiers[maxIndex]!, upToKm: delivery.maxRadiusKm };
    setDelivery({ ...delivery, tiers: sortTiers(tiers) });
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500">
          Delivery pricing, payment methods and owner notifications.
        </p>
      </div>

      {feedback &&
        feedback.section !== "hours" &&
        feedback.section !== "pricing" && (
          <div
            role={feedback.ok ? "status" : "alert"}
            className={`rounded-lg p-3 text-sm ${
              feedback.ok
                ? "bg-emerald-50 text-emerald-800"
                : "bg-red-50 text-red-700"
            }`}
          >
            {feedback.text}
          </div>
        )}

      {/* Store profile */}
      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-1 flex items-center gap-2 text-base font-bold text-gray-900">
          <Store className="h-4 w-4 text-emerald-600" /> Store profile
        </h2>
        <p className="mb-4 text-xs text-gray-500">
          Printed on order bills, the PDF invoice and Telegram messages.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-gray-700">
              Shop name
            </span>
            <input
              type="text"
              value={profile.shopName}
              onChange={(event) =>
                setProfile({ ...profile, shopName: event.target.value })
              }
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-gray-700">
              Phone
            </span>
            <input
              type="tel"
              value={profile.phone}
              onChange={(event) =>
                setProfile({ ...profile, phone: event.target.value })
              }
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-gray-700">
              Public email
            </span>
            <input
              type="email"
              value={profile.email}
              onChange={(event) =>
                setProfile({ ...profile, email: event.target.value })
              }
              placeholder="hello@kalkistore.live"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <span className="mt-1 block text-xs text-gray-500">
              Shown in the footer, on the contact page and in Google&apos;s
              store listing. Leave empty to hide it.
            </span>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-gray-700">
              Address
            </span>
            <input
              type="text"
              value={profile.address}
              onChange={(event) =>
                setProfile({ ...profile, address: event.target.value })
              }
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-gray-700">
              PAN / VAT number
            </span>
            <input
              type="text"
              value={profile.panVat}
              onChange={(event) =>
                setProfile({ ...profile, panVat: event.target.value })
              }
              placeholder="e.g. 123456789"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-gray-700">
              WhatsApp number
            </span>
            <input
              type="tel"
              value={profile.whatsapp}
              onChange={(event) =>
                setProfile({ ...profile, whatsapp: event.target.value })
              }
              placeholder="+977 98XXXXXXXX"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-gray-700">
              Telegram username
            </span>
            <input
              type="text"
              value={profile.telegram}
              onChange={(event) =>
                setProfile({ ...profile, telegram: event.target.value })
              }
              placeholder="@kalki_store"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-gray-700">
              Google Maps link
            </span>
            <input
              type="url"
              value={profile.googleMapsUrl}
              onChange={(event) =>
                setProfile({ ...profile, googleMapsUrl: event.target.value })
              }
              placeholder="https://maps.app.goo.gl/..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <span className="mt-1 block text-xs text-gray-500">
              Used for the footer &quot;Get directions&quot; link and the
              Google Business Profile reference in structured data.
            </span>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-gray-700">
              Facebook page
            </span>
            <input
              type="url"
              value={profile.facebookUrl}
              onChange={(event) =>
                setProfile({ ...profile, facebookUrl: event.target.value })
              }
              placeholder="https://www.facebook.com/..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-gray-700">
              Instagram profile
            </span>
            <input
              type="url"
              value={profile.instagramUrl}
              onChange={(event) =>
                setProfile({ ...profile, instagramUrl: event.target.value })
              }
              placeholder="https://www.instagram.com/..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </label>
        </div>

        <p className="mt-3 text-xs text-gray-500">
          The WhatsApp and Telegram links appear on the checkout page, contact
          page and footer so customers can chat with the shop directly. The
          WhatsApp number is also the destination for the &quot;send order on
          WhatsApp&quot; button on each order confirmation page, so keep it up
          to date. Leave a field empty to hide that link.
        </p>

        <button
          onClick={() => save("profile", "/api/admin/store-profile", profile)}
          disabled={saving !== ""}
          className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {saving === "profile" ? "Saving…" : "Save store profile"}
        </button>
      </section>

      {/* Developer profile */}
      {developer && (
      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-1 flex items-center gap-2 text-base font-bold text-gray-900">
          <UserRound className="h-4 w-4 text-emerald-600" /> Developer profile
        </h2>
        <p className="mb-4 text-xs text-gray-500">
          Shown on the /developed page, linked as &quot;Developed by&quot; in the
          footer. Leave a field empty to hide it.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          {DEVELOPER_FIELDS.map(({ key, label, placeholder, type, full, textarea }) => (
            <label key={key} className={full ? "block sm:col-span-2" : "block"}>
              <span className="mb-1 block text-xs font-medium text-gray-700">
                {label}
              </span>
              {textarea ? (
                <textarea
                  value={developer[key]}
                  onChange={(event) =>
                    setDeveloper({ ...developer, [key]: event.target.value })
                  }
                  rows={3}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              ) : (
                <input
                  type={type ?? "text"}
                  value={developer[key]}
                  onChange={(event) =>
                    setDeveloper({ ...developer, [key]: event.target.value })
                  }
                  placeholder={placeholder}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              )}
            </label>
          ))}
        </div>

        <div className="mt-3">
          <ImageUploadField
            label="Profile photo"
            value={developer.photoUrl}
            onChange={(url) => setDeveloper({ ...developer, photoUrl: url })}
            folder="kalki-store/developer"
          />
        </div>

        <button
          onClick={() =>
            save("developer", "/api/admin/developer-profile", developer)
          }
          disabled={saving !== ""}
          className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {saving === "developer" ? "Saving…" : "Save developer profile"}
        </button>
      </section>
      )}

      {/* Store hours */}
      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-gray-900">
          <Clock className="h-4 w-4 text-emerald-600" /> Store hours
        </h2>

        <label className="mb-4 flex items-center gap-2 rounded-lg bg-amber-50 p-3 text-sm">
          <input
            type="checkbox"
            checked={delivery.manuallyClosed}
            onChange={(event) =>
              setDelivery({ ...delivery, manuallyClosed: event.target.checked })
            }
            className="accent-amber-600"
          />
          <span className="font-medium text-amber-800">
            Temporarily close the store (blocks all new orders)
          </span>
        </label>

        <div className="space-y-2">
          {DAYS.map(({ key, label }) => {
            const day = delivery.storeHours.days[key];
            return (
              <div
                key={key}
                className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-2 text-sm"
              >
                <span className="text-gray-700">{label}</span>
                <input
                  type="time"
                  value={day.open}
                  disabled={day.closed}
                  onChange={(event) =>
                    setDelivery({
                      ...delivery,
                      storeHours: {
                        ...delivery.storeHours,
                        days: {
                          ...delivery.storeHours.days,
                          [key]: { ...day, open: event.target.value },
                        },
                      },
                    })
                  }
                  className="rounded-lg border border-gray-300 px-2 py-1 text-sm disabled:bg-gray-100"
                />
                <input
                  type="time"
                  value={day.close}
                  disabled={day.closed}
                  onChange={(event) =>
                    setDelivery({
                      ...delivery,
                      storeHours: {
                        ...delivery.storeHours,
                        days: {
                          ...delivery.storeHours.days,
                          [key]: { ...day, close: event.target.value },
                        },
                      },
                    })
                  }
                  className="rounded-lg border border-gray-300 px-2 py-1 text-sm disabled:bg-gray-100"
                />
                <label className="flex items-center gap-1 text-xs text-gray-500">
                  <input
                    type="checkbox"
                    checked={day.closed}
                    onChange={(event) =>
                      setDelivery({
                        ...delivery,
                        storeHours: {
                          ...delivery.storeHours,
                          days: {
                            ...delivery.storeHours.days,
                            [key]: { ...day, closed: event.target.checked },
                          },
                        },
                      })
                    }
                    className="accent-red-500"
                  />
                  Closed
                </label>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => saveDeliverySection("hours", delivery)}
          disabled={saving !== ""}
          className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {saving === "hours" ? "Saving…" : "Save store hours"}
        </button>
        {feedbackBox("hours")}
      </section>

      {/* Delivery pricing */}
      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-gray-900">
          <MapPin className="h-4 w-4 text-emerald-600" /> Delivery pricing
        </h2>

        {/* Store location: the single centre every distance is measured from. */}
        <div className="mb-4 rounded-lg border border-gray-200 bg-gray-50 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-gray-700">
              Store location (centre of the delivery radius)
            </p>
            <button
              type="button"
              onClick={() =>
                setDelivery({ ...delivery, storeLat: null, storeLng: null })
              }
              className="text-xs font-medium text-gray-500 underline underline-offset-2 hover:text-red-600"
            >
              Clear to server default
            </button>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-gray-500">
            This is the point used for every distance and fee calculation - the
            checker, the cart, checkout and order validation. Saved values here
            override the server default (STORE_LAT / STORE_LNG); clear both
            fields to go back to it.
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-700">
                Latitude
              </span>
              <input
                type="number"
                step="any"
                min={-90}
                max={90}
                value={
                  delivery.storeLat !== null && Number.isFinite(delivery.storeLat)
                    ? delivery.storeLat
                    : ""
                }
                onChange={(event) =>
                  setDelivery({
                    ...delivery,
                    storeLat:
                      event.target.value.trim() === ""
                        ? null
                        : Number(event.target.value),
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-700">
                Longitude
              </span>
              <input
                type="number"
                step="any"
                min={-180}
                max={180}
                value={
                  delivery.storeLng !== null && Number.isFinite(delivery.storeLng)
                    ? delivery.storeLng
                    : ""
                }
                onChange={(event) =>
                  setDelivery({
                    ...delivery,
                    storeLng:
                      event.target.value.trim() === ""
                        ? null
                        : Number(event.target.value),
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </label>
          </div>
          <p className="mt-1 text-xs text-gray-500">
            Tip: right-click your shop on Google Maps and copy the two numbers
            (latitude first).
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-gray-700">
              Maximum radius (km)
            </span>
            <input
              type="number"
              step="0.5"
              min={0.5}
              max={100}
              value={
                Number.isFinite(delivery.maxRadiusKm)
                  ? delivery.maxRadiusKm
                  : ""
              }
              onChange={(event) =>
                setDelivery({
                  ...delivery,
                  maxRadiusKm:
                    event.target.value.trim() === ""
                      ? NaN
                      : Number(event.target.value),
                })
              }
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-gray-700">
              Free delivery above (Rs, blank to disable)
            </span>
            <input
              type="number"
              step="1"
              min={0}
              value={
                delivery.freeDeliveryAbove !== null &&
                Number.isFinite(delivery.freeDeliveryAbove)
                  ? delivery.freeDeliveryAbove
                  : ""
              }
              onChange={(event) =>
                setDelivery({
                  ...delivery,
                  freeDeliveryAbove:
                    event.target.value.trim() === ""
                      ? null
                      : Number(event.target.value),
                })
              }
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </label>
        </div>

        <div className="mt-4 space-y-2">
          <p className="text-xs font-medium text-gray-700">Distance tiers</p>
          {delivery.tiers.map((tier, index) => (
            <div key={index} className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-gray-500">Up to</span>
              <input
                type="number"
                step="0.5"
                min={0.5}
                max={100}
                value={Number.isFinite(tier.upToKm) ? tier.upToKm : ""}
                onChange={(event) => {
                  const tiers = [...delivery.tiers];
                  tiers[index] = {
                    ...tier,
                    upToKm:
                      event.target.value.trim() === ""
                        ? NaN
                        : Number(event.target.value),
                  };
                  setDelivery({ ...delivery, tiers });
                }}
                className="w-20 rounded-lg border border-gray-300 px-2 py-1 text-sm"
              />
              <span className="text-xs text-gray-500">km → Rs</span>
              <input
                type="number"
                step="1"
                min={0}
                value={Number.isFinite(tier.fee) ? tier.fee : ""}
                onChange={(event) => {
                  const tiers = [...delivery.tiers];
                  tiers[index] = {
                    ...tier,
                    fee:
                      event.target.value.trim() === ""
                        ? NaN
                        : Number(event.target.value),
                  };
                  setDelivery({ ...delivery, tiers });
                }}
                className="w-24 rounded-lg border border-gray-300 px-2 py-1 text-sm"
              />
              <button
                type="button"
                onClick={() =>
                  setDelivery({
                    ...delivery,
                    tiers: delivery.tiers.filter((_, i) => i !== index),
                  })
                }
                className="rounded p-1 text-gray-400 hover:text-red-600"
                aria-label="Remove tier"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            disabled={nextDistance === null}
            onClick={() => {
              if (nextDistance === null) return;
              setDelivery({
                ...delivery,
                tiers: sortTiers([
                  ...delivery.tiers,
                  { upToKm: nextDistance, fee: 0 },
                ]),
              });
            }}
            className="flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline disabled:cursor-not-allowed disabled:text-gray-400 disabled:no-underline"
          >
            <Plus className="h-3.5 w-3.5" /> Add tier
          </button>
          {delivery.tiers.length >= MAX_DELIVERY_TIERS && (
            <p className="text-xs text-gray-500">
              Maximum of {MAX_DELIVERY_TIERS} tiers reached.
            </p>
          )}
          {duplicateTier !== null && (
            <p
              role="alert"
              className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800"
            >
              Two tiers both end at {duplicateTier} km - give each tier a
              different distance.
            </p>
          )}
          {uncoveredRadius !== null && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
              <span>
                Last tier ends at {lastTier!.upToKm} km, below the maximum
                radius ({uncoveredRadius} km).
              </span>
              <button
                type="button"
                onClick={raiseLastTierToMax}
                className="font-semibold underline underline-offset-2 hover:text-amber-950"
              >
                Set last tier to {uncoveredRadius} km
              </button>
            </div>
          )}
          <p className="text-xs text-gray-400">
            The last tier must reach the maximum radius. Tiers are sorted by
            distance when saved.
          </p>
        </div>

        <button
          type="button"
          onClick={() => saveDeliverySection("pricing", delivery)}
          disabled={saving !== ""}
          className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {saving === "pricing" ? "Saving…" : "Save delivery pricing"}
        </button>
        {feedbackBox("pricing")}
      </section>

      {/* Payment */}
      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-gray-900">
          <CreditCard className="h-4 w-4 text-emerald-600" /> Payment
        </h2>

        <label className="mb-4 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={payment.codEnabled}
            onChange={(event) =>
              setPayment({ ...payment, codEnabled: event.target.checked })
            }
            className="accent-emerald-600"
          />
          <span className="text-gray-700">Enable cash on delivery</span>
        </label>

        <p className="mb-4 rounded-lg bg-gray-50 p-3 text-xs leading-relaxed text-gray-600">
          These QR codes are shown on the pay page and printed on the bill. A
          bill is rebuilt from these settings each time it is opened, so changing
          a QR here updates every new and reprinted bill - paper that was already
          printed keeps the old code.
        </p>

        <div className="space-y-4">
          {payment.paymentQrs.map((qr, index) => (
            <div
              key={index}
              className="space-y-2 rounded-lg border border-gray-200 p-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-700">
                  QR #{index + 1}
                </span>
                <button
                  onClick={() =>
                    setPayment({
                      ...payment,
                      paymentQrs: payment.paymentQrs.filter(
                        (_, i) => i !== index
                      ),
                    })
                  }
                  className="rounded p-1 text-gray-400 hover:text-red-600"
                  aria-label="Remove QR"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  value={qr.label_en}
                  onChange={(event) => {
                    const paymentQrs = [...payment.paymentQrs];
                    paymentQrs[index] = {
                      ...qr,
                      label_en: event.target.value,
                    };
                    setPayment({ ...payment, paymentQrs });
                  }}
                  placeholder="Label (e.g. eSewa)"
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
                <input
                  value={qr.accountDetails}
                  onChange={(event) => {
                    const paymentQrs = [...payment.paymentQrs];
                    paymentQrs[index] = {
                      ...qr,
                      accountDetails: event.target.value,
                    };
                    setPayment({ ...payment, paymentQrs });
                  }}
                  placeholder="Account details"
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <ImageUploadField
                label="QR image"
                value={qr.imageUrl}
                onChange={(url) => {
                  const paymentQrs = [...payment.paymentQrs];
                  paymentQrs[index] = { ...qr, imageUrl: url };
                  setPayment({ ...payment, paymentQrs });
                }}
                folder="kalki-store/payment"
              />
            </div>
          ))}

          <button
            onClick={() =>
              setPayment({
                ...payment,
                paymentQrs: [...payment.paymentQrs, { ...EMPTY_QR }],
              })
            }
            className="flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
          >
            <Plus className="h-3.5 w-3.5" /> Add payment QR
          </button>
        </div>

        <button
          onClick={() =>
            save("payment", "/api/payment-settings", {
              codEnabled: payment.codEnabled,
              paymentQrs: activeQrs,
            })
          }
          disabled={saving !== ""}
          className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {saving === "payment" ? "Saving…" : "Save payment settings"}
        </button>
      </section>

      {/* Notifications */}
      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-1 flex items-center gap-2 text-base font-bold text-gray-900">
          <BellRing className="h-4 w-4 text-emerald-600" /> Order notifications
        </h2>
        <p className="mb-4 text-xs text-gray-500">
          Every order event is sent to all enabled Telegram chats. The PDF
          invoice is attached for Developer and Owner only.
        </p>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-gray-700">
            Alert email (Resend, optional)
          </span>
          <input
            type="email"
            value={notifications.ownerAlertEmail}
            placeholder="owner@example.com"
            onChange={(event) =>
              setNotifications({
                ...notifications,
                ownerAlertEmail: event.target.value,
              })
            }
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <span className="mt-1 block text-xs text-gray-500">
            Leave empty to disable email alerts.
          </span>
        </label>

        <div className="mt-4 rounded-lg border border-gray-200 p-4">
          <h3 className="text-sm font-semibold text-gray-900">
            Telegram bot
            {notifications.telegramBotTokenSource === "settings" && (
              <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                Saved in Settings
              </span>
            )}
            {notifications.telegramBotTokenSource === "env" && (
              <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                Using .env token
              </span>
            )}
            {notifications.telegramBotTokenSource === "none" && (
              <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700">
                Not configured
              </span>
            )}
          </h3>
          <p className="mt-0.5 text-xs text-gray-500">
            One bot sends to all three chats. Each person must open the bot in
            Telegram and press Start first.
          </p>
          <label className="mt-3 block">
            <span className="mb-1 block text-xs font-medium text-gray-700">
              Bot token
            </span>
            <input
              type="password"
              autoComplete="off"
              value={notifications.telegramBotToken}
              placeholder={
                notifications.telegramBotTokenSource === "none"
                  ? "123456789:AA..."
                  : "Leave blank to keep the current token"
              }
              onChange={(event) =>
                setNotifications({
                  ...notifications,
                  telegramBotToken: event.target.value,
                })
              }
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <span className="mt-1 block text-xs text-gray-500">
              {notifications.telegramBotTokenSource === "env"
                ? "Using the bot token from the server (.env). Leave blank to keep it, or paste a new token to override it here."
                : notifications.telegramBotTokenSource === "settings"
                  ? "Using the token saved here. Leave blank to keep it."
                  : "Create a bot with @BotFather and paste its token here."}
            </span>
          </label>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div className="rounded-lg border border-gray-200 p-4">
            <h3 className="text-sm font-semibold text-gray-900">
              Developer Telegram
            </h3>
            <label className="mt-3 block">
              <span className="mb-1 block text-xs font-medium text-gray-700">
                Chat ID
              </span>
              <input
                type="text"
                value={notifications.developerTelegramChatId}
                placeholder="e.g. 5916007068"
                onChange={(event) =>
                  setNotifications({
                    ...notifications,
                    developerTelegramChatId: event.target.value,
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={notifications.developerTelegramEnabled}
                onChange={(event) =>
                  setNotifications({
                    ...notifications,
                    developerTelegramEnabled: event.target.checked,
                  })
                }
                className="accent-emerald-600"
              />
              <span className="text-gray-700">Enabled</span>
            </label>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                onClick={() => test("telegram_developer")}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                Send test
              </button>
              {testResult.telegram_developer && (
                <span className="text-xs text-gray-500">
                  {testResult.telegram_developer}
                </span>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 p-4">
            <h3 className="text-sm font-semibold text-gray-900">
              Owner Telegram
            </h3>
            <label className="mt-3 block">
              <span className="mb-1 block text-xs font-medium text-gray-700">
                Chat ID
              </span>
              <input
                type="text"
                value={notifications.ownerTelegramChatId}
                placeholder="Owner's chat ID"
                onChange={(event) =>
                  setNotifications({
                    ...notifications,
                    ownerTelegramChatId: event.target.value,
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={notifications.telegramEnabled}
                onChange={(event) =>
                  setNotifications({
                    ...notifications,
                    telegramEnabled: event.target.checked,
                  })
                }
                className="accent-emerald-600"
              />
              <span className="text-gray-700">Enabled</span>
            </label>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                onClick={() => test("telegram_owner")}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                Send test
              </button>
              {testResult.telegram_owner && (
                <span className="text-xs text-gray-500">
                  {testResult.telegram_owner}
                </span>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 p-4">
            <h3 className="text-sm font-semibold text-gray-900">
              Delivery Telegram
            </h3>
            <label className="mt-3 block">
              <span className="mb-1 block text-xs font-medium text-gray-700">
                Chat ID
              </span>
              <input
                type="text"
                value={notifications.deliveryTelegramChatId}
                placeholder="Delivery person's chat ID"
                onChange={(event) =>
                  setNotifications({
                    ...notifications,
                    deliveryTelegramChatId: event.target.value,
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={notifications.deliveryTelegramEnabled}
                onChange={(event) =>
                  setNotifications({
                    ...notifications,
                    deliveryTelegramEnabled: event.target.checked,
                  })
                }
                className="accent-emerald-600"
              />
              <span className="text-gray-700">Enabled</span>
            </label>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                onClick={() => test("telegram_delivery")}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                Send test
              </button>
              {testResult.telegram_delivery && (
                <span className="text-xs text-gray-500">
                  {testResult.telegram_delivery}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={notifications.emailEnabled}
              onChange={(event) =>
                setNotifications({
                  ...notifications,
                  emailEnabled: event.target.checked,
                })
              }
              className="accent-emerald-600"
            />
            <span className="text-gray-700">Email</span>
          </label>
          <button
            onClick={() => test("email")}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            Send test email
          </button>
          {testResult.email && (
            <span className="text-xs text-gray-500">
              Email: {testResult.email}
            </span>
          )}
        </div>

        <button
          onClick={async () => {
            const tokenEntered = notifications.telegramBotToken.trim() !== "";
            const ok = await save(
              "notifications",
              "/api/admin/notification-settings",
              notifications
            );
            if (ok) {
              setNotifications((current) =>
                current
                  ? {
                      ...current,
                      telegramBotToken: "",
                      telegramBotTokenConfigured:
                        current.telegramBotTokenConfigured || tokenEntered,
                      telegramBotTokenSource: tokenEntered
                        ? "settings"
                        : current.telegramBotTokenSource,
                    }
                  : current
              );
            }
          }}
          disabled={saving !== ""}
          className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {saving === "notifications" ? "Saving…" : "Save notification settings"}
        </button>
      </section>
    </div>
  );
}
