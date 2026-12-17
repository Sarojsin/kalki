import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, isSameOriginRequest } from "@/lib/auth";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { getNotificationSettings, resolveTelegramConfig } from "@/lib/settings";
import { sendTelegram } from "@/lib/notify/telegram";
import { sendEmail } from "@/lib/notify/email";

const bodySchema = z.object({
  channel: z.enum([
    "telegram",
    "telegram_developer",
    "telegram_owner",
    "telegram_delivery",
    "email",
  ]),
});

export const POST = withErrorHandling(
  "settings.notifications.test",
  async (request: Request) => {
    const admin = await requireAdmin();
    if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
    if (!(await isSameOriginRequest())) {
      return jsonError(403, "Cross-origin request rejected", "CSRF");
    }

    const parsed = await parseJson(request, bodySchema);
    if (!parsed.ok) return parsed.response;

    const settings = await getNotificationSettings();

    if (parsed.data.channel === "email") {
      const result = await sendEmail(
        {
          subject: "Kalki Store test",
          html: "<p>Email notifications are working.</p>",
          text: "Email notifications are working.",
        },
        settings.ownerAlertEmail,
        settings.emailEnabled
      );
      return NextResponse.json(result);
    }

    const telegram = resolveTelegramConfig(settings);
    const role =
      parsed.data.channel === "telegram_delivery"
        ? "delivery"
        : parsed.data.channel === "telegram_owner"
          ? "owner"
          : "developer";
    const enabled =
      role === "delivery"
        ? settings.deliveryTelegramEnabled
        : role === "owner"
          ? settings.telegramEnabled
          : settings.developerTelegramEnabled;
    const chatId =
      role === "delivery"
        ? telegram.deliveryChatId
        : role === "owner"
          ? telegram.ownerChatId
          : telegram.developerChatId;
    const label = role[0].toUpperCase() + role.slice(1);

    const result = await sendTelegram(
      [
        `<b>Kalki Store test</b>\n${label} Telegram notifications are working.`,
      ],
      enabled,
      { token: telegram.botToken, chatId }
    );
    return NextResponse.json(result);
  }
);
