import { describe, expect, it } from "vitest";
import {
  buildOrderMessage,
  escapeHtml,
  formatKathmanduTime,
  type MessageOrder,
} from "@/lib/orderMessage";

function makeOrder(overrides: Partial<MessageOrder> = {}): MessageOrder {
  const items = Array.from({ length: 3 }, (_, index) => ({
    name_en: `Item ${index + 1}`,
    name_ne: `सामान ${index + 1}`,
    unit: "1 kg",
    price: 100,
    qty: 2,
    lineTotal: 200,
  }));

  return {
    _id: "64b000000000000000000001",
    orderNumber: "ORD-2026-0007",
    customer: {
      name: "Sita Sharma",
      phone: "9800000000",
      note: "Ring the bell twice",
      address: "House 12, Baneshwor",
    },
    items,
    itemsTotal: 600,
    deliveryDistanceKm: 3.4,
    deliveryFee: 60,
    total: 660,
    location: { lat: 27.7012, lng: 85.321 },
    paymentMethod: "qr",
    paymentStatus: "submitted",
    paymentQrUsed: { label_en: "eSewa" },
    transactionId: "8842XXXXX",
    status: "new",
    createdAt: new Date("2026-12-03T08:47:00Z"),
    ...overrides,
  };
}

function makeLargeOrder(itemCount: number): MessageOrder {
  const items = Array.from({ length: itemCount }, (_, index) => ({
    name_en: `Very long product name for testing chunk boundaries ${index + 1}`,
    name_ne: `परीक्षण सामान ${index + 1}`,
    unit: "1 kg",
    price: 250,
    qty: 2,
    lineTotal: 500,
  }));

  return makeOrder({
    items,
    itemsTotal: items.length * 500,
    total: items.length * 500 + 60,
  });
}

describe("escapeHtml", () => {
  it("escapes angle brackets and ampersands", () => {
    expect(escapeHtml("<b>Ram & Co</b>")).toBe("&lt;b&gt;Ram &amp; Co&lt;/b&gt;");
  });

  it("leaves Devanagari untouched", () => {
    expect(escapeHtml("सीता शर्मा")).toBe("सीता शर्मा");
  });
});

describe("formatKathmanduTime", () => {
  it("renders Nepal time with the NPT suffix", () => {
    expect(formatKathmanduTime(new Date("2026-12-03T08:47:00Z"))).toBe(
      "2026-12-03 14:32 NPT"
    );
  });
});

describe("buildOrderMessage", () => {
  it("escapes customer text in Telegram HTML", () => {
    const message = buildOrderMessage(
      makeOrder({ customer: { name: "<b>Ram</b>", phone: "9800000000" } }),
      "created"
    );
    expect(message.telegramHtml).toContain("&lt;b&gt;Ram&lt;/b&gt;");
    expect(message.telegramHtml).not.toContain("<b>Ram</b>");
  });

  it("includes the dashboard link when an app URL is provided", () => {
    const message = buildOrderMessage(makeOrder(), "created", {
      appUrl: "https://kalki.example.com/",
    });
    expect(message.telegramHtml).toContain(
      "https://kalki.example.com/admin/orders/64b000000000000000000001"
    );
  });

  it("omits the dashboard link when no app URL is provided", () => {
    const message = buildOrderMessage(makeOrder(), "created");
    expect(message.telegramHtml).not.toContain("/admin/orders/");
  });

  it("keeps every Telegram chunk under the limit with balanced tags", () => {
    const message = buildOrderMessage(makeLargeOrder(60), "created");

    expect(message.telegramChunks.length).toBeGreaterThan(1);

    for (const chunk of message.telegramChunks) {
      expect(chunk.length).toBeLessThanOrEqual(3800);
      const opens = (chunk.match(/<b>/g) ?? []).length;
      const closes = (chunk.match(/<\/b>/g) ?? []).length;
      expect(opens).toBe(closes);
    }
  });

  it("preserves item order across chunks", () => {
    const message = buildOrderMessage(makeLargeOrder(60), "created");
    const combined = message.telegramChunks.join("\n");
    const first = combined.indexOf("boundaries 1 (");
    const last = combined.indexOf("boundaries 60 (");
    expect(first).toBeGreaterThan(-1);
    expect(last).toBeGreaterThan(first);
  });

  it("compacts long WhatsApp messages and drops the note and screenshot", () => {
    const message = buildOrderMessage(makeLargeOrder(20), "created");
    expect(message.whatsappFull.length).toBeGreaterThan(1800);
    expect(message.whatsappCompact.length).toBeLessThanOrEqual(1800);
    expect(message.whatsappCompact).toContain("more items");
    expect(message.whatsappCompact).not.toContain("Ring the bell twice");
    expect(message.whatsappCompact).toContain("Grand total");
    expect(message.whatsappCompact).toContain("maps.google.com");
  });

  it("uses a customer-voice header for WhatsApp", () => {
    const message = buildOrderMessage(makeOrder(), "created");
    expect(message.whatsappFull.startsWith("My order — ORD-2026-0007")).toBe(true);
  });

  it("renders a COD order without a transaction id", () => {
    const message = buildOrderMessage(
      makeOrder({
        paymentMethod: "cod",
        paymentStatus: "not_required",
        transactionId: null,
        paymentQrUsed: null,
      }),
      "created"
    );
    expect(message.telegramHtml).toContain("Cash on Delivery");
    expect(message.telegramHtml).not.toContain("Transaction ID");
  });

  it("reports a cash order that was paid online as verified, not on delivery", () => {
    const message = buildOrderMessage(
      makeOrder({
        paymentMethod: "cod",
        paymentStatus: "verified",
        transactionId: "ABC123",
        paymentQrUsed: { label_en: "eSewa" },
      }),
      "payment_verified"
    );
    expect(message.telegramHtml).toContain("Paid online");
    expect(message.telegramHtml).toContain("do not collect cash");
    expect(message.telegramHtml).toContain("ABC123");
    expect(message.telegramHtml).not.toContain("Payment on delivery");
    expect(message.whatsappFull).toContain("do not collect cash");
  });

  it("flags a cash order whose online payment is awaiting review", () => {
    const message = buildOrderMessage(
      makeOrder({
        paymentMethod: "cod",
        paymentStatus: "submitted",
        paymentQrUsed: { label_en: "eSewa" },
      }),
      "payment_submitted"
    );
    expect(message.telegramHtml).toContain("Awaiting verification");
    expect(message.telegramHtml).not.toContain("Payment on delivery");
  });

  it("tells the rider to collect cash when the online payment was rejected", () => {
    const message = buildOrderMessage(
      makeOrder({
        paymentMethod: "cod",
        paymentStatus: "rejected",
        paymentQrUsed: null,
      }),
      "payment_rejected"
    );
    expect(message.telegramHtml).toContain("collect cash");
  });

  it("uses an event-specific heading", () => {
    const message = buildOrderMessage(makeOrder(), "payment_verified");
    expect(message.telegramHtml).toContain("Payment Verified");
    expect(message.emailSubject).toContain("Payment verified");
  });

  it("prepends the shop bill header when a store profile is provided", () => {
    const message = buildOrderMessage(makeOrder(), "created", {
      storeProfile: {
        shopName: "Kalki Store",
        phone: "9800000000",
        address: "Baneshwor, Kathmandu",
        panVat: "123456789",
      },
    });
    expect(message.telegramHtml).toContain("🧾 Kalki Store");
    expect(message.telegramHtml).toContain("PAN/VAT");
    expect(message.telegramHtml).toContain("123456789");
    expect(message.telegramHtml).toContain("Baneshwor, Kathmandu");
    expect(message.telegramHtml.indexOf("Kalki Store")).toBeLessThan(
      message.telegramHtml.indexOf("New Order")
    );
  });

  it("omits the shop header when no store profile is provided", () => {
    const message = buildOrderMessage(makeOrder(), "created");
    expect(message.telegramHtml).not.toContain("PAN/VAT");
  });

  it("shows the unit rate when quantity is more than one", () => {
    const message = buildOrderMessage(makeOrder(), "created");
    expect(message.telegramHtml).toContain("× 2 @ Rs 100");
  });
});
