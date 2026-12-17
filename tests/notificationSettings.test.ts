import { afterEach, describe, expect, it, vi } from "vitest";
import { notificationSettingsSchema } from "@/lib/validation";
import {
  defaultNotificationSettings,
  resolveTelegramConfig,
} from "@/lib/settings";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("notification settings schema", () => {
  it("defaults the new Telegram recipient fields for older payloads", () => {
    const parsed = notificationSettingsSchema.parse({
      ownerAlertEmail: "owner@example.com",
      telegramEnabled: true,
      emailEnabled: true,
    });
    expect(parsed.ownerTelegramChatId).toBe("");
    expect(parsed.telegramBotToken).toBe("");
    expect(parsed.deliveryTelegramEnabled).toBe(true);
    expect(parsed.deliveryTelegramChatId).toBe("");
  });

  it("accepts separate owner and delivery chats with one bot token", () => {
    const parsed = notificationSettingsSchema.parse({
      ownerAlertEmail: "owner@example.com",
      telegramEnabled: true,
      ownerTelegramChatId: "111111111",
      telegramBotToken: "123456:ABC-def",
      deliveryTelegramEnabled: true,
      deliveryTelegramChatId: "222222222",
      emailEnabled: true,
    });
    expect(parsed.ownerTelegramChatId).toBe("111111111");
    expect(parsed.deliveryTelegramChatId).toBe("222222222");
    expect(parsed.telegramBotToken).toBe("123456:ABC-def");
  });
});

describe("resolveTelegramConfig", () => {
  it("falls back to legacy env vars for the owner", () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "env-token");
    vi.stubEnv("TELEGRAM_CHAT_ID", "env-chat");
    const config = resolveTelegramConfig(defaultNotificationSettings());
    expect(config.botToken).toBe("env-token");
    expect(config.ownerChatId).toBe("env-chat");
    expect(config.deliveryChatId).toBe("");
  });

  it("prefers saved settings over env vars", () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "env-token");
    vi.stubEnv("TELEGRAM_CHAT_ID", "env-chat");
    const config = resolveTelegramConfig({
      ...defaultNotificationSettings(),
      telegramBotToken: "saved-token",
      ownerTelegramChatId: "111",
      deliveryTelegramChatId: "222",
    });
    expect(config).toEqual({
      botToken: "saved-token",
      ownerChatId: "111",
      deliveryChatId: "222",
    });
  });
});
