import { describe, expect, it } from "vitest";
import { telegramHref, whatsappHref } from "@/lib/chatLinks";
import { storeProfileSchema } from "@/lib/validation";

describe("chat links", () => {
  it("builds a wa.me link from a phone number", () => {
    expect(whatsappHref("+977 980-0000000")).toBe("https://wa.me/9779800000000");
  });

  it("returns null when no WhatsApp number is set", () => {
    expect(whatsappHref("")).toBeNull();
    expect(whatsappHref(undefined)).toBeNull();
  });

  it("normalises Telegram handles and links", () => {
    expect(telegramHref("@kalki_store")).toBe("https://t.me/kalki_store");
    expect(telegramHref("kalki_store")).toBe("https://t.me/kalki_store");
    expect(telegramHref("https://t.me/kalki_store")).toBe("https://t.me/kalki_store");
    expect(telegramHref("")).toBeNull();
  });
});

describe("store profile schema", () => {
  it("defaults chat contacts to empty strings", () => {
    const parsed = storeProfileSchema.parse({ shopName: "Kalki Store" });
    expect(parsed.whatsapp).toBe("");
    expect(parsed.telegram).toBe("");
  });

  it("accepts chat contacts", () => {
    const parsed = storeProfileSchema.parse({
      shopName: "Kalki Store",
      whatsapp: "+977 9800000000",
      telegram: "@kalki_store",
    });
    expect(parsed.whatsapp).toBe("+977 9800000000");
    expect(parsed.telegram).toBe("@kalki_store");
  });
});
