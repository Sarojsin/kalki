import { ObjectId } from "mongodb";
import { getCollection } from "./db";
import { logger } from "./logger";
import {
  buildOrderMessage,
  type MessageOrder,
  type OrderEvent,
} from "./orderMessage";
import { sendEmail } from "./notify/email";
import { sendTelegram, sendTelegramDocument } from "./notify/telegram";
import type { ChannelResult } from "./notify/types";
import {
  DEFAULT_PAYMENT_SETTINGS,
  DEFAULT_STORE_PROFILE,
  getNotificationSettings,
  getPaymentSettings,
  getStoreProfile,
  resolveTelegramConfig,
} from "./settings";
import { buildInvoicePdf } from "./invoicePdf";

export type NotificationChannel =
  | "telegram"
  | "telegram:developer"
  | "telegram:owner"
  | "telegram:delivery"
  | "email";

export type NotificationDeliveryChannel =
  | "telegram:developer"
  | "telegram:owner"
  | "telegram:delivery"
  | "email";

export interface NotificationEntry {
  channel: NotificationChannel;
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
  delivered: NotificationDeliveryChannel[];
  bothFailed: boolean;
}

function toObjectId(id: unknown): ObjectId | null {
  if (id instanceof ObjectId) return id;
  if (typeof id === "string" && /^[a-f0-9]{24}$/i.test(id)) {
    return new ObjectId(id);
  }
  return null;
}

/**
 * Legacy single-recipient entries went to the env chat ID, which is the
 * developer chat (the owner chat is configured only in Settings).
 */
function channelKey(channel: NotificationEntry["channel"]) {
  return channel === "telegram" ? "telegram:developer" : channel;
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

/** Worst outcome of two sends on the same channel, with attempts summed. */
function combine(a: ChannelResult, b: ChannelResult): ChannelResult {
  const attempts = a.attempts + b.attempts;
  if (b.status === "skipped") return { ...a, attempts };
  if (a.status === "skipped") return { ...b, attempts };
  if (a.status === "sent" && b.status === "sent") {
    return { status: "sent", attempts, error: null };
  }
  if (a.status === "failed" && b.status === "failed") {
    return { status: "failed", attempts, error: a.error ?? b.error };
  }
  return { status: "partial", attempts, error: a.error ?? b.error };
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
    const [settings, storeProfile] = await Promise.all([
      getNotificationSettings(),
      getStoreProfile().catch(() => DEFAULT_STORE_PROFILE),
    ]);
    const telegramConfig = resolveTelegramConfig(settings);

    const alreadySent = new Set(
      (order.notifications ?? [])
        .filter(
          (n) =>
            !options.force && (n.status === "sent" || n.status === "partial")
        )
        .map((n) => `${channelKey(n.channel)}:${n.event}`)
    );

    const recipients = [
      {
        channel: "telegram:developer" as const,
        chatId: telegramConfig.developerChatId,
        enabled: settings.developerTelegramEnabled,
        includeInvoice: true,
      },
      {
        channel: "telegram:owner" as const,
        chatId: telegramConfig.ownerChatId,
        enabled: settings.telegramEnabled,
        includeInvoice: true,
      },
      {
        channel: "telegram:delivery" as const,
        chatId: telegramConfig.deliveryChatId,
        enabled: settings.deliveryTelegramEnabled,
        includeInvoice: false,
      },
    ].map((recipient) => ({
      ...recipient,
      shouldSend:
        recipient.enabled &&
        !alreadySent.has(`${recipient.channel}:${event}`),
    }));

    const sendTelegramChannel = recipients.some((r) => r.shouldSend);
    const sendEmailChannel =
      !alreadySent.has(`email:${event}`) && settings.emailEnabled;

    if (!sendTelegramChannel && !sendEmailChannel) {
      return { delivered: [], bothFailed: false };
    }

    const message = buildOrderMessage(
      { ...order, _id: String(order._id) },
      event,
      { appUrl: process.env.APP_URL, storeProfile }
    );

    const sendTelegramTo = async (
      recipient: (typeof recipients)[number]
    ): Promise<ChannelResult | null> => {
      if (!recipient.shouldSend) return null;

      const target = {
        token: telegramConfig.botToken,
        chatId: recipient.chatId,
      };
      const textResult = await sendTelegram(
        message.telegramChunks,
        notificationsEnabled,
        target
      );
      if (event !== "created" || !recipient.includeInvoice) return textResult;

      // New orders also get the PDF invoice as a Telegram document for the
      // developer and owner. The QR is resolved from current settings so the
      // attached bill is printable at the door even when the customer chose
      // cash on delivery.
      try {
        const payment = await getPaymentSettings().catch(
          () => DEFAULT_PAYMENT_SETTINGS
        );
        const pdf = await buildInvoicePdf(
          { ...order, _id: String(order._id) },
          storeProfile,
          {
            qrs: payment.paymentQrs
              .filter(
                (qr) => qr.active !== false && qr.imageUrl.trim() !== ""
              )
              .map((qr) => ({
                label: qr.label_en,
                imageUrl: qr.imageUrl,
                accountDetails: qr.accountDetails,
              })),
          }
        );
        const documentResult = await sendTelegramDocument(
          { filename: `invoice-${order.orderNumber}.pdf`, data: pdf },
          `🧾 Invoice ${order.orderNumber}`,
          notificationsEnabled,
          target
        );
        return combine(textResult, documentResult);
      } catch (error) {
        logger.warn("invoice.build_failed", {
          orderId: String(order._id),
          error: error instanceof Error ? error.message : String(error),
        });
        return textResult;
      }
    };

    const [telegramResults, emailResult] = await Promise.all([
      Promise.all(recipients.map(sendTelegramTo)),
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
    for (let i = 0; i < recipients.length; i++) {
      const result = telegramResults[i];
      if (result) entries.push(entry(recipients[i].channel, event, result));
    }
    if (emailResult) entries.push(entry("email", event, emailResult));

    const attemptedTelegram = telegramResults.filter(
      (result): result is ChannelResult => result !== null
    );
    const bothFailed =
      attemptedTelegram.length > 0 &&
      attemptedTelegram.every((result) => result.status === "failed") &&
      emailResult?.status === "failed";

    const delivered: NotificationDeliveryChannel[] = [];
    for (let i = 0; i < recipients.length; i++) {
      const result = telegramResults[i];
      if (result && (result.status === "sent" || result.status === "partial")) {
        delivered.push(recipients[i].channel);
      }
    }
    if (
      emailResult &&
      (emailResult.status === "sent" || emailResult.status === "partial")
    ) {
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
      telegramDeveloper: telegramResults[0]?.status ?? "not-requested",
      telegramOwner: telegramResults[1]?.status ?? "not-requested",
      telegramDelivery: telegramResults[2]?.status ?? "not-requested",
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
