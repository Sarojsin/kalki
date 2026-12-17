import { afterEach, describe, expect, it, vi } from "vitest";
import { notificationSettingsSchema } from "@/lib/validation";
import {
  defaultNotificationSettings,
  resolveTelegramConfig,
  telegramTokenSource,
} from "@/lib/settings";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("notification settings schema", () => {
  it("defaults the Telegram recipient fields for older payloads", () => {
    const parsed = notificationSettingsSchema.parse({
      ownerAlertEmail: "",
      telegramEnabled: true,
      emailEnabled: true,
    });
    expect(parsed.developerTelegramEnabled).toBe(true);
    expect(parsed.developerTelegramChatId).toBe("");
    expect(parsed.ownerTelegramChatId).toBe("");
    expect(parsed.telegramBotToken).toBe("");
    expect(parsed.deliveryTelegramEnabled).toBe(true);
    expect(parsed.deliveryTelegramChatId).toBe("");
  });

  it("accepts developer, owner and delivery chats with one bot token", () => {
    const parsed = notificationSettingsSchema.parse({
      ownerAlertEmail: "owner@example.com",
      telegramEnabled: true,
      developerTelegramEnabled: true,
      developerTelegramChatId: "5916007068",
      ownerTelegramChatId: "111111111",
      telegramBotToken: "123456:ABC-def",
      deliveryTelegramEnabled: true,
      deliveryTelegramChatId: "222222222",
      emailEnabled: true,
    });
    expect(parsed.developerTelegramChatId).toBe("5916007068");
    expect(parsed.ownerTelegramChatId).toBe("111111111");
    expect(parsed.deliveryTelegramChatId).toBe("222222222");
    expect(parsed.telegramBotToken).toBe("123456:ABC-def");
  });
});

describe("resolveTelegramConfig", () => {
  it("maps legacy env vars to the bot token and developer chat", () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "env-token");
    vi.stubEnv("TELEGRAM_CHAT_ID", "env-chat");
    const settings = defaultNotificationSettings();
    const config = resolveTelegramConfig(settings);
    expect(config).toEqual({
      botToken: "env-token",
      developerChatId: "env-chat",
      ownerChatId: "",
      deliveryChatId: "",
    });
    expect(telegramTokenSource(settings)).toBe("env");
  });

  it("prefers saved settings over env vars", () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "env-token");
    vi.stubEnv("TELEGRAM_CHAT_ID", "env-chat");
    const settings = {
      ...defaultNotificationSettings(),
      telegramBotToken: "saved-token",
      developerTelegramChatId: "5916007068",
      ownerTelegramChatId: "111",
      deliveryTelegramChatId: "222",
    };
    const config = resolveTelegramConfig(settings);
    expect(config).toEqual({
      botToken: "saved-token",
      developerChatId: "5916007068",
      ownerChatId: "111",
      deliveryChatId: "222",
    });
    expect(telegramTokenSource(settings)).toBe("settings");
  });
});
