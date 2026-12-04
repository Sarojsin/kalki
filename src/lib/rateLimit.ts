import { getCollection } from "./db";

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface RateLimitDoc {
  _id: string;
  count: number;
  expiresAt: Date;
}

/**
 * Fixed-window rate limiter backed by MongoDB so it survives serverless
 * instances. `rateLimits.expiresAt` has a TTL index (see ensureIndexes).
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const now = Date.now();
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const id = `${key}:${windowStart}`;

  const collection = await getCollection<RateLimitDoc>("rateLimits");
  const doc = await collection.findOneAndUpdate(
    { _id: id },
    {
      $inc: { count: 1 },
      $setOnInsert: {
        expiresAt: new Date(windowStart + windowMs * 2),
      },
    },
    { upsert: true, returnDocument: "after" }
  );

  const count = Number(doc?.count ?? 1);
  return {
    ok: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((windowStart + windowMs - now) / 1000)
    ),
  };
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}
