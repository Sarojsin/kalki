import { cookies, headers } from "next/headers";
import bcrypt from "bcryptjs";
import { getCollection } from "./db";
import {
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  signSession,
  verifySession,
  type AdminSession,
} from "./session";

export type { AdminSession };

export interface AdminUserDoc {
  _id: unknown;
  email: string;
  passwordHash: string;
  name: string;
  role: "admin";
  createdAt: Date;
  lastLoginAt?: Date;
}

export async function findAdminByEmail(
  email: string
): Promise<AdminUserDoc | null> {
  const users = await getCollection<AdminUserDoc>("users");
  return users.findOne({ email: email.trim().toLowerCase() });
}

export async function verifyPassword(
  plain: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function setSessionCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

/** Reads and verifies the admin session from the request cookies. */
export async function getSession(): Promise<AdminSession | null> {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value);
}

/**
 * Every admin API route must call this independently of `proxy.ts`.
 * Returns the session, or null when the caller is not an authenticated admin.
 */
export async function requireAdmin(): Promise<AdminSession | null> {
  return getSession();
}

export async function issueSession(user: AdminUserDoc): Promise<string> {
  const token = await signSession({
    userId: String(user._id),
    email: user.email,
    role: "admin",
  });
  await setSessionCookie(token);
  return token;
}

/**
 * Minimal CSRF defence for cookie-authenticated mutations: the request must
 * originate from the same site (or carry no Origin at all, e.g. curl).
 */
export async function isSameOriginRequest(): Promise<boolean> {
  const h = await headers();
  const origin = h.get("origin");
  if (!origin) return true;

  const host = h.get("host");
  if (!host) return false;

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
