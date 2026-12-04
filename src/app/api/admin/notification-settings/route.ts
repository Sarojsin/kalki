import { NextResponse } from "next/server";
import { requireAdmin, isSameOriginRequest } from "@/lib/auth";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { notificationSettingsSchema } from "@/lib/validation";
import {
  getNotificationSettings,
  saveNotificationSettings,
} from "@/lib/settings";

export const GET = withErrorHandling("settings.notifications.get", async () => {
  const admin = await requireAdmin();
  if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
  return NextResponse.json(await getNotificationSettings());
});

export const PUT = withErrorHandling(
  "settings.notifications.put",
  async (request: Request) => {
    const admin = await requireAdmin();
    if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
    if (!(await isSameOriginRequest())) {
      return jsonError(403, "Cross-origin request rejected", "CSRF");
    }

    const parsed = await parseJson(request, notificationSettingsSchema);
    if (!parsed.ok) return parsed.response;

    await saveNotificationSettings(parsed.data);
    return NextResponse.json({ success: true });
  }
);
