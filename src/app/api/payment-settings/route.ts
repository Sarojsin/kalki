import { NextResponse } from "next/server";
import { requireAdmin, isSameOriginRequest } from "@/lib/auth";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { paymentSettingsSchema } from "@/lib/validation";
import { getPaymentSettings, savePaymentSettings } from "@/lib/settings";

export const GET = withErrorHandling("settings.payment.get", async () => {
  const admin = await requireAdmin();
  if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
  return NextResponse.json(await getPaymentSettings());
});

export const PUT = withErrorHandling("settings.payment.put", async (request: Request) => {
  const admin = await requireAdmin();
  if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
  if (!(await isSameOriginRequest())) {
    return jsonError(403, "Cross-origin request rejected", "CSRF");
  }

  const parsed = await parseJson(request, paymentSettingsSchema);
  if (!parsed.ok) return parsed.response;

  const qrs = [...parsed.data.paymentQrs].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
  );

  await savePaymentSettings({ ...parsed.data, paymentQrs: qrs });
  return NextResponse.json({ success: true });
});
