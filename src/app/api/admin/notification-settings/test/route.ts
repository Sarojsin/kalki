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
    const isDelivery = parsed.data.channel === "telegram_delivery";
    const enabled = isDelivery
      ? settings.deliveryTelegramEnabled
      : settings.telegramEnabled;
    const chatId = isDelivery
      ? telegram.deliveryChatId
      : telegram.ownerChatId;
    const label = isDelivery ? "Delivery" : "Owner";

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
