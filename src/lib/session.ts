import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "kalki_admin";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const ALG = "HS256";

export interface AdminSession {
  userId: string;
  email: string;
  role: "admin";
}

function secretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be set and at least 32 characters long");
  }
  return new TextEncoder().encode(secret);
}

/**
 * Edge-safe session helpers. This module must not import `next/headers` or
 * `mongodb` so that it can be used from `proxy.ts`.
 */
export async function signSession(session: AdminSession): Promise<string> {
  return new SignJWT({ email: session.email, role: session.role })
    .setProtectedHeader({ alg: ALG })
    .setSubject(session.userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(secretKey());
}

export async function verifySession(
  token: string | undefined
): Promise<AdminSession | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      algorithms: [ALG],
    });
    if (payload.role !== "admin" || !payload.sub) return null;
    return {
      userId: payload.sub,
      email: String(payload.email ?? ""),
      role: "admin",
    };
  } catch {
    return null;
  }
}
