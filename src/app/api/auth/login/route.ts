import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getCollection } from "@/lib/db";
import { findAdminByEmail, issueSession, type AdminUserDoc } from "@/lib/auth";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { loginSchema } from "@/lib/validation";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { logger } from "@/lib/logger";

// Constant dummy hash so a missing user costs the same as a wrong password.
let dummyHash: string | null = null;
function getDummyHash(): string {
  if (!dummyHash) {
    dummyHash = bcrypt.hashSync("kalki-dummy-password", 12);
  }
  return dummyHash;
}

export const POST = withErrorHandling("auth.login", async (request: Request) => {
  const ip = clientIp(request);
  const ipLimit = await rateLimit(`login:ip:${ip}`, 10, 15 * 60_000);
  if (!ipLimit.ok) {
    return jsonError(
      429,
      "Too many login attempts. Please wait 15 minutes.",
      "RATE_LIMITED"
    );
  }

  const parsed = await parseJson(request, loginSchema);
  if (!parsed.ok) return parsed.response;

  const email = parsed.data.email.trim().toLowerCase();
  const emailLimit = await rateLimit(`login:email:${email}`, 10, 15 * 60_000);
  if (!emailLimit.ok) {
    return jsonError(
      429,
      "Too many login attempts. Please wait 15 minutes.",
      "RATE_LIMITED"
    );
  }

  const user = await findAdminByEmail(email);

  const passwordMatches = await bcrypt.compare(
    parsed.data.password,
    user?.passwordHash ?? getDummyHash()
  );

  if (!user || !passwordMatches) {
    logger.warn("auth.login_failed", { email, ip });
    return jsonError(401, "Invalid email or password", "INVALID_CREDENTIALS");
  }

  await issueSession(user as AdminUserDoc);

  const users = await getCollection("users");
  await users.updateOne(
    { _id: user._id as never },
    { $set: { lastLoginAt: new Date() } }
  );

  logger.info("auth.login_success", { email, ip });

  return NextResponse.json({ success: true });
});
