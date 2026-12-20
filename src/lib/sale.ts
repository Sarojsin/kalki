/**
 * Pure, client-safe helpers for Sale products.
 *
 * Sale products are a separate collection with their own original price,
 * sale price and deadline. Nothing here touches the database so the storefront
 * cards, countdown timer, admin panel and server-side order pricing all derive
 * the same numbers from the same rules.
 */

export interface SaleTiming {
  originalPrice: number;
  salePrice: number;
  saleEndsAt: string | Date;
  active?: boolean;
  inStock?: boolean;
}

/** What the storefront receives for one live sale product. */
export interface StorefrontSale {
  _id: string;
  name_en: string;
  name_ne: string;
  unit: string;
  imageUrl: string;
  originalPrice: number;
  salePrice: number;
  /** ISO timestamp; the countdown counts down to this. */
  saleEndsAt: string;
  inStock: boolean;
}

/** Nepal is UTC+05:45 all year round (no daylight saving). */
const KATHMANDU_OFFSET_MINUTES = 5 * 60 + 45;

/**
 * Snapshot of the current clock. Server components call this once and pass the
 * value down so the server HTML and the first client render agree.
 */
export function nowMs(): number {
  return Date.now();
}

/** Whole-percent discount: 100 -> 60 gives 40. 0 when there is no real saving. */
export function discountPercent(
  originalPrice: number,
  salePrice: number
): number {
  if (!Number.isFinite(originalPrice) || !Number.isFinite(salePrice)) return 0;
  if (originalPrice <= 0 || salePrice < 0 || salePrice >= originalPrice) {
    return 0;
  }
  return Math.round(((originalPrice - salePrice) / originalPrice) * 100);
}

export function saleEndMs(sale: { saleEndsAt: string | Date }): number {
  const value = sale.saleEndsAt;
  const ms =
    typeof value === "string"
      ? Date.parse(value)
      : value instanceof Date
        ? value.getTime()
        : NaN;
  return Number.isFinite(ms) ? ms : NaN;
}

/**
 * Whether a sale is visible to customers: switched on (unless the caller
 * already filtered active ones) and not past its end time.
 */
export function isSaleLive(
  sale: SaleTiming,
  now: number | Date = Date.now()
): boolean {
  if (sale.active === false) return false;
  const end = saleEndMs(sale);
  if (!Number.isFinite(end)) return false;
  return end > (typeof now === "number" ? now : now.getTime());
}

export type SaleStatus = "live" | "ended" | "hidden" | "soldOut";

/** Admin-facing status of a sale product. */
export function saleStatus(
  sale: { saleEndsAt: string | Date; active?: boolean; inStock?: boolean },
  now: number | Date = Date.now()
): SaleStatus {
  const end = saleEndMs(sale);
  const nowMs = typeof now === "number" ? now : now.getTime();
  if (!Number.isFinite(end) || end <= nowMs) return "ended";
  if (sale.active === false) return "hidden";
  if (sale.inStock === false) return "soldOut";
  return "live";
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
  expired: boolean;
}

export function countdownParts(
  endsAtMs: number,
  nowMs: number = Date.now()
): CountdownParts {
  if (!Number.isFinite(endsAtMs)) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalMs: 0,
      expired: true,
    };
  }
  const remaining = endsAtMs - nowMs;
  const expired = remaining <= 0;
  const totalMs = Math.max(0, remaining);
  // Round up so the last second shows 00:00:01 rather than 00:00:00.
  const totalSeconds = expired ? 0 : Math.ceil(totalMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, totalMs, expired };
}

/** "2d 05:12:30" when days remain, otherwise "05:12:30". */
export function formatCountdown(parts: CountdownParts): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  const clock = `${pad(parts.hours)}:${pad(parts.minutes)}:${pad(parts.seconds)}`;
  return parts.days > 0 ? `${parts.days}d ${clock}` : clock;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Converts a `<input type="datetime-local">` value entered in Nepal time
 * ("YYYY-MM-DDTHH:mm") into a UTC ISO timestamp for the API. Null when the
 * value is not a complete date and time.
 */
export function kathmanduLocalToUtcIso(local: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(
    local.trim()
  );
  if (!match) return null;
  const [, year, month, day, hour, minute] = match;
  const utcMs =
    Date.UTC(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour),
      Number(minute)
    ) -
    KATHMANDU_OFFSET_MINUTES * 60_000;
  if (!Number.isFinite(utcMs)) return null;
  return new Date(utcMs).toISOString();
}

/** UTC timestamp -> "YYYY-MM-DDTHH:mm" in Nepal time, for editing in admin. */
export function toKathmanduInputValue(value: string | Date): string {
  const ms = typeof value === "string" ? Date.parse(value) : value.getTime();
  if (!Number.isFinite(ms)) return "";
  const shifted = new Date(ms + KATHMANDU_OFFSET_MINUTES * 60_000);
  return `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(
    shifted.getUTCDate()
  )}T${pad2(shifted.getUTCHours())}:${pad2(shifted.getUTCMinutes())}`;
}
