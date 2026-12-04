import { getCollection } from "./db";

const TIMEZONE = "Asia/Kathmandu";

export function kathmanduYear(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
  }).format(now);
}

/**
 * Sequential, collision-free order numbers: ORD-2026-0001.
 *
 * Uses an atomic counter document per year so concurrent checkouts can never
 * receive the same number. A unique index on `orders.orderNumber` is the final
 * safety net.
 */
export async function nextOrderNumber(now: Date = new Date()): Promise<string> {
  const year = kathmanduYear(now);
  const counters = await getCollection("counters");

  const result = await counters.findOneAndUpdate(
    { _id: `order-${year}` as unknown as never },
    {
      $inc: { seq: 1 },
      $setOnInsert: { createdAt: now, year },
    },
    { upsert: true, returnDocument: "after" }
  );

  const seq = Number(result?.seq ?? 1);
  return `ORD-${year}-${String(seq).padStart(4, "0")}`;
}
