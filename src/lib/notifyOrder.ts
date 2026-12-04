import { ObjectId } from "mongodb";
import { getCollection } from "./db";
import { logger } from "./logger";
import {
  buildOrderMessage,
  type MessageOrder,
  type OrderEvent,
} from "./orderMessage";
import { sendEmail } from "./notify/email";
import { sendTelegram } from "./notify/telegram";
import type { ChannelResult } from "./notify/types";
import { getNotificationSettings } from "./settings";

export interface NotificationEntry {
  channel: "telegram" | "email";
  event: OrderEvent;
  status: "sent" | "partial" | "failed" | "skipped";
  attempts: number;
  error: string | null;
  sentAt: Date;
}

export interface NotifiableOrder extends Omit<MessageOrder, "_id"> {
  _id: unknown;
  notifications?: NotificationEntry[];
}

export interface NotifyOptions {
  /** Resend: ignore the "already sent" guard and deliver again. */
  force?: boolean;
}

export interface NotifyResult {
  delivered: ("telegram" | "email")[];
  bothFailed: boolean;
}

function toObjectId(id: unknown): ObjectId | null {
  if (id instanceof ObjectId) return id;
  if (typeof id === "string" && /^[a-f0-9]{24}$/i.test(id)) {
    return new ObjectId(id);
  }
  return null;
}

function entry(
  channel: NotificationEntry["channel"],
  event: OrderEvent,
  result: ChannelResult
): NotificationEntry {
  return {
    channel,
    event,
    status: result.status,
    attempts: result.attempts,
    error: result.error,
    sentAt: new Date(),
  };
}

/**
 * Builds, delivers and records an order notification across every channel.
 *
 * Guarantees:
 *  - Never throws. Notification failure must never break checkout.
 *  - Records the truthful outcome per channel so the dashboard cannot lie.
 *  - Skips channels that already delivered this event unless `force` is set.
 */
export async function notifyOrder(
  order: NotifiableOrder,
  event: OrderEvent,
  options: NotifyOptions = {}
): Promise<NotifyResult> {
  const notificationsEnabled = process.env.NOTIFICATIONS_ENABLED !== "false";

  try {
    const settings = await getNotificationSettings();
    const alreadySent = new Set(
      (order.notifications ?? [])
        .filter(
          (n) =>
            !options.force && (n.status === "sent" || n.status === "partial")
        )
        .map((n) => `${n.channel}:${n.event}`)
    );

    const sendTelegramChannel =
      !alreadySent.has(`telegram:${event}`) && settings.telegramEnabled;
    const sendEmailChannel =
      !alreadySent.has(`email:${event}`) && settings.emailEnabled;

    if (!sendTelegramChannel && !sendEmailChannel) {
      return { delivered: [], bothFailed: false };
    }

    const message = buildOrderMessage(
      { ...order, _id: String(order._id) },
      event,
      { appUrl: process.env.APP_URL }
    );

    const [telegramResult, emailResult] = await Promise.all([
      sendTelegramChannel
        ? sendTelegram(message.telegramChunks, notificationsEnabled)
        : Promise.resolve(null),
      sendEmailChannel
        ? sendEmail(
            {
              subject: message.emailSubject,
              html: message.emailHtml,
              text: message.emailText,
            },
            settings.ownerAlertEmail,
            notificationsEnabled
          )
        : Promise.resolve(null),
    ]);

    const entries: NotificationEntry[] = [];
    if (telegramResult) entries.push(entry("telegram", event, telegramResult));
    if (emailResult) entries.push(entry("email", event, emailResult));

    const bothFailed =
      telegramResult?.status === "failed" && emailResult?.status === "failed";

    const delivered: ("telegram" | "email")[] = [];
    if (telegramResult && telegramResult.status !== "failed") {
      delivered.push("telegram");
    }
    if (emailResult && emailResult.status !== "failed") {
      delivered.push("email");
    }

    const id = toObjectId(order._id);
    if (id && entries.length > 0) {
      const orders = await getCollection("orders");
      await orders.updateOne(
        { _id: id },
        {
          $push: { notifications: { $each: entries } } as never,
          $set: { notifyAlert: bothFailed, updatedAt: new Date() },
        }
      );
    }

    logger.info("notify.recorded", {
      orderId: String(order._id),
      event,
      telegram: telegramResult?.status ?? "not-requested",
      email: emailResult?.status ?? "not-requested",
      bothFailed,
    });

    if (bothFailed && settings.ownerAlertEmail) {
      // Last-ditch alert. Email just failed, but the failure may be transient;
      // the dashboard banner is the guaranteed fallback.
      await sendEmail(
        {
          subject: `⚠️ No alert delivered — ${order.orderNumber}`,
          html: `<p>Order <strong>${order.orderNumber}</strong> was received, but neither Telegram nor email delivery succeeded. Open the admin dashboard.</p>`,
          text: `Order ${order.orderNumber} was received, but no notification channel succeeded. Open the admin dashboard.`,
        },
        settings.ownerAlertEmail,
        true
      );
    }

    return { delivered, bothFailed };
  } catch (error) {
    logger.error("notify.unexpected", {
      orderId: String(order._id),
      event,
      error: error instanceof Error ? error.message : String(error),
    });
    return { delivered: [], bothFailed: false };
  }
}
