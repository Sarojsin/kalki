export interface DayHours {
  open: string; // HH:MM, 24h
  close: string; // HH:MM, 24h
  closed: boolean;
}

export interface StoreHours {
  timezone: string;
  days: {
    mon: DayHours;
    tue: DayHours;
    wed: DayHours;
    thu: DayHours;
    fri: DayHours;
    sat: DayHours;
    sun: DayHours;
  };
}

export interface StoreOpenInput {
  manuallyClosed?: boolean;
  storeHours: StoreHours;
}

export type StoreClosedReason =
  | "manually_closed"
  | "day_closed"
  | "outside_hours";

export interface StoreOpenResult {
  open: boolean;
  reason?: StoreClosedReason;
  opensAt?: string;
  closesAt?: string;
}

const WEEKDAY_MAP: Record<string, keyof StoreHours["days"]> = {
  Mon: "mon",
  Tue: "tue",
  Wed: "wed",
  Thu: "thu",
  Fri: "fri",
  Sat: "sat",
  Sun: "sun",
};

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

/**
 * Server-authoritative store-open check. Pure and unit tested.
 * No overnight hours in v1: `close` must be after `open`.
 */
export function isStoreOpen(
  input: StoreOpenInput,
  now: Date = new Date()
): StoreOpenResult {
  if (input.manuallyClosed) {
    return { open: false, reason: "manually_closed" };
  }

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: input.storeHours.timezone || "Asia/Kathmandu",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  const dayKey = WEEKDAY_MAP[get("weekday")];
  if (!dayKey) return { open: false, reason: "outside_hours" };

  const day = input.storeHours.days[dayKey];
  if (!day || day.closed) {
    return { open: false, reason: "day_closed" };
  }

  const nowMinutes = Number(get("hour")) * 60 + Number(get("minute"));
  const openMinutes = toMinutes(day.open);
  const closeMinutes = toMinutes(day.close);

  if (nowMinutes < openMinutes || nowMinutes >= closeMinutes) {
    return {
      open: false,
      reason: "outside_hours",
      opensAt: day.open,
      closesAt: day.close,
    };
  }

  return { open: true, opensAt: day.open, closesAt: day.close };
}
