import { NextResponse } from "next/server";
import { requireAdmin, isSameOriginRequest } from "@/lib/auth";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { notificationSettingsSchema } from "@/lib/validation";
import {
  getNotificationSettings,
  resolveTelegramConfig,
  saveNotificationSettings,
  telegramTokenSource,
} from "@/lib/settings";

export const GET = withErrorHandling("settings.notifications.get", async () => {
  const admin = await requireAdmin();
  if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
  const settings = await getNotificationSettings();
  const telegram = resolveTelegramConfig(settings);

  // Never return the bot token itself. The UI only needs to know whether one
  // is configured and whether it comes from Settings or the server env.
  return NextResponse.json({
    ...settings,
    developerTelegramChatId: telegram.developerChatId,
    ownerTelegramChatId: telegram.ownerChatId,
    deliveryTelegramChatId: telegram.deliveryChatId,
    telegramBotToken: "",
    telegramBotTokenConfigured: Boolean(telegram.botToken),
    telegramBotTokenSource: telegramTokenSource(settings),
  });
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

    const existing = await getNotificationSettings();
    const next = {
      ...parsed.data,
      // A blank token field means "keep the existing token".
      telegramBotToken:
        parsed.data.telegramBotToken.trim() || existing.telegramBotToken,
    };
    await saveNotificationSettings(next);

    const telegram = resolveTelegramConfig(next);
    return NextResponse.json({
      success: true,
      telegramBotTokenConfigured: Boolean(telegram.botToken),
      telegramBotTokenSource: telegramTokenSource(next),
    });
  }
);
