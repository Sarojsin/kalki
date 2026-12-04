import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";
import { withErrorHandling } from "@/lib/http";

export const POST = withErrorHandling("auth.logout", async () => {
  await clearSessionCookie();
  return NextResponse.json({ success: true });
});
