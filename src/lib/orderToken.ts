import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

const TOKEN_BYTES = 32; // 256 bits of entropy

/**
 * Order access tokens are returned to the client exactly once and stored only
 * as a SHA-256 hash. A database leak therefore does not expose live order links.
 */
export function generateOrderToken(): { token: string; hash: string } {
  const token = randomBytes(TOKEN_BYTES).toString("base64url");
  return { token, hash: hashOrderToken(token) };
}

export function hashOrderToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

/** Constant-time comparison for hashes. */
export function hashesMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/** Accepts `?t=` from a URL and returns a normalised token or null. */
export function readOrderToken(value: string | string[] | undefined): string | null {
  const token = Array.isArray(value) ? value[0] : value;
  if (!token || token.length < 20 || token.length > 200) return null;
  return token;
}
