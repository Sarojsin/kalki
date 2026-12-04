import { NextResponse } from "next/server";
import { requireAdmin, isSameOriginRequest } from "@/lib/auth";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { deliverySettingsSchema } from "@/lib/validation";
import { getDeliverySettings, saveDeliverySettings } from "@/lib/settings";

export const GET = withErrorHandling("settings.delivery.get", async () => {
  const admin = await requireAdmin();
  if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
  return NextResponse.json(await getDeliverySettings());
});

export const PUT = withErrorHandling("settings.delivery.put", async (request: Request) => {
  const admin = await requireAdmin();
  if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
  if (!(await isSameOriginRequest())) {
    return jsonError(403, "Cross-origin request rejected", "CSRF");
  }

  const parsed = await parseJson(request, deliverySettingsSchema);
  if (!parsed.ok) return parsed.response;

  const sorted = [...parsed.data.tiers].sort((a, b) => a.upToKm - b.upToKm);
  await saveDeliverySettings({ ...parsed.data, tiers: sorted });

  return NextResponse.json({ success: true });
});
