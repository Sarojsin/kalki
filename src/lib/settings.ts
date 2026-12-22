import { getCollection } from "./db";
import { getEnvStoreCoords, resolveStoreCoords } from "./config";
import type {
  DeliverySettingsInput,
  DeveloperProfileInput,
  NotificationSettingsInput,
  PaymentSettingsInput,
  StoreProfileInput,
} from "./validation";

export type SettingsId =
  | "delivery"
  | "payment"
  | "notifications"
  | "storeProfile"
  | "developerProfile";

const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

function defaultStoreHours() {
  const days = {} as Record<
    (typeof WEEKDAYS)[number],
    { open: string; close: string; closed: boolean }
  >;
  for (const day of WEEKDAYS) {
    days[day] = { open: "07:00", close: "21:00", closed: false };
  }
  return { timezone: "Asia/Kathmandu" as const, days };
}

export const DEFAULT_DELIVERY_SETTINGS: DeliverySettingsInput = {
  maxRadiusKm: 8,
  tiers: [
    { upToKm: 2, fee: 30 },
    { upToKm: 5, fee: 60 },
    { upToKm: 8, fee: 100 },
  ],
  freeDeliveryAbove: 1500,
  // Null = use the deployment's STORE_LAT / STORE_LNG until the owner saves
  // coordinates in Settings.
  storeLat: null,
  storeLng: null,
  manuallyClosed: false,
  storeHours: defaultStoreHours(),
};

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettingsInput = {
  codEnabled: true,
  paymentQrs: [],
};

export function defaultNotificationSettings(): NotificationSettingsInput {
  return {
    ownerAlertEmail: process.env.OWNER_ALERT_EMAIL || "",
    telegramEnabled: true,
    developerTelegramEnabled: true,
    developerTelegramChatId: "",
    ownerTelegramChatId: "",
    telegramBotToken: "",
    deliveryTelegramEnabled: true,
    deliveryTelegramChatId: "",
    emailEnabled: true,
  };
}

/**
 * Resolves the Telegram bot token and chat IDs.
 *
 * Saved Settings win. The legacy `TELEGRAM_BOT_TOKEN` and
 * `TELEGRAM_CHAT_ID` env vars are fallbacks for the bot token and the
 * developer chat (the env chat ID was originally the developer's chat).
 */
export function resolveTelegramConfig(settings: NotificationSettingsInput) {
  return {
    botToken:
      settings.telegramBotToken.trim() ||
      process.env.TELEGRAM_BOT_TOKEN ||
      "",
    developerChatId:
      settings.developerTelegramChatId.trim() ||
      process.env.TELEGRAM_CHAT_ID ||
      "",
    ownerChatId: settings.ownerTelegramChatId.trim(),
    deliveryChatId: settings.deliveryTelegramChatId.trim(),
  };
}

export function telegramTokenSource(
  settings: NotificationSettingsInput
): "settings" | "env" | "none" {
  if (settings.telegramBotToken.trim()) return "settings";
  if (process.env.TELEGRAM_BOT_TOKEN) return "env";
  return "none";
}

async function readSettings<T>(id: SettingsId, fallback: T): Promise<T> {
  const collection = await getCollection<{ _id: SettingsId } & Record<string, unknown>>(
    "settings"
  );
  const doc = await collection.findOne({ _id: id });
  if (!doc) return fallback;
  const { _id, ...rest } = doc;
  return { ...fallback, ...rest } as T;
}

async function writeSettings(id: SettingsId, value: object): Promise<void> {
  const collection = await getCollection("settings");
  await collection.updateOne(
    { _id: id as unknown as never },
    { $set: { ...value, updatedAt: new Date() } },
    { upsert: true }
  );
}

export function getDeliverySettings() {
  return readSettings<DeliverySettingsInput>(
    "delivery",
    DEFAULT_DELIVERY_SETTINGS
  );
}

/**
 * The shop's coordinates - the centre of the delivery radius.
 *
 * This is THE function every distance calculation goes through, so the
 * checker, cart, checkout, order validation and SEO can never disagree:
 * Settings wins, then the deployment env vars, then a fallback (see
 * `resolveStoreCoords`).
 */
export async function getStoreCoords(): Promise<{ lat: number; lng: number }> {
  try {
    const delivery = await getDeliverySettings();
    return resolveStoreCoords(delivery.storeLat, delivery.storeLng);
  } catch {
    return getEnvStoreCoords();
  }
}

/**
 * The live delivery radius, safe to call from metadata and pages: a database
 * hiccup returns the default instead of failing the render.
 */
export async function getRadiusKm(): Promise<number> {
  try {
    const delivery = await getDeliverySettings();
    return delivery.maxRadiusKm;
  } catch {
    return DEFAULT_DELIVERY_SETTINGS.maxRadiusKm;
  }
}

export function saveDeliverySettings(value: DeliverySettingsInput) {
  return writeSettings("delivery", value);
}

export function getPaymentSettings() {
  return readSettings<PaymentSettingsInput>("payment", DEFAULT_PAYMENT_SETTINGS);
}

export function savePaymentSettings(value: PaymentSettingsInput) {
  return writeSettings("payment", value);
}

export function getNotificationSettings() {
  return readSettings<NotificationSettingsInput>(
    "notifications",
    defaultNotificationSettings()
  );
}

export function saveNotificationSettings(value: NotificationSettingsInput) {
  return writeSettings("notifications", value);
}

export const DEFAULT_STORE_PROFILE: StoreProfileInput = {
  shopName: "Kalki Store",
  phone: process.env.STORE_PHONE || "",
  email: process.env.OWNER_EMAIL || "hello@kalkistore.live",
  address: process.env.STORE_ADDRESS || "Kathmandu, Nepal",
  panVat: process.env.STORE_PAN_VAT || "",
  whatsapp: process.env.OWNER_WHATSAPP || process.env.NEXT_PUBLIC_OWNER_WHATSAPP || "",
  telegram: process.env.OWNER_TELEGRAM || "",
  googleMapsUrl: process.env.STORE_GOOGLE_MAPS_URL || "",
  facebookUrl: process.env.STORE_FACEBOOK_URL || "",
  instagramUrl: process.env.STORE_INSTAGRAM_URL || "",
};

export function getStoreProfile() {
  return readSettings<StoreProfileInput>(
    "storeProfile",
    DEFAULT_STORE_PROFILE
  );
}

export function saveStoreProfile(value: StoreProfileInput) {
  return writeSettings("storeProfile", value);
}

export const DEFAULT_DEVELOPER_PROFILE: DeveloperProfileInput = {
  name: "",
  role: "",
  bio: "",
  bio_ne: "",
  photoUrl: "",
  location: "",
  email: "",
  phone: "",
  website: "",
  github: "",
  linkedin: "",
  facebook: "",
  instagram: "",
};

export function getDeveloperProfile() {
  return readSettings<DeveloperProfileInput>(
    "developerProfile",
    DEFAULT_DEVELOPER_PROFILE
  );
}

export function saveDeveloperProfile(value: DeveloperProfileInput) {
  return writeSettings("developerProfile", value);
}
