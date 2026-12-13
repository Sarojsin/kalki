import { describe, expect, it } from "vitest";
import { buildInvoicePdf } from "@/lib/invoicePdf";
import type { MessageOrder } from "@/lib/orderMessage";
import type { StoreProfileInput } from "@/lib/validation";

const profile: StoreProfileInput = {
  shopName: "Kalki Store",
  phone: "9800000000",
  email: "hello@kalkistore.com.np",
  address: "Baneshwor, Kathmandu",
  panVat: "123456789",
  whatsapp: "9800000000",
  telegram: "@kalki_store",
};

function makeOrder(overrides: Partial<MessageOrder> = {}): MessageOrder {
  return {
    _id: "64b000000000000000000001",
    orderNumber: "ORD-2026-0007",
    customer: {
      name: "Sita Sharma",
      phone: "9800000000",
      note: "Ring the bell twice",
      address: "House 12, Baneshwor",
    },
    items: [
      {
        name_en: "Wai Wai Chicken",
        name_ne: "वाई वाई चिकन",
        unit: "1 pc",
        price: 20,
        qty: 3,
        lineTotal: 60,
      },
    ],
    itemsTotal: 60,
    deliveryDistanceKm: 0.9,
    deliveryFee: 30,
    total: 90,
    location: { lat: 27.7012, lng: 85.321 },
    paymentMethod: "cod",
    paymentStatus: "not_required",
    paymentQrUsed: null,
    transactionId: null,
    status: "new",
    createdAt: new Date("2026-12-03T08:47:00Z"),
    ...overrides,
  };
}

describe("buildInvoicePdf", () => {
  it("produces a valid non-empty PDF", async () => {
    const pdf = await buildInvoicePdf(makeOrder(), profile);
    expect(pdf.byteLength).toBeGreaterThan(1000);
    const head = Buffer.from(pdf.slice(0, 5)).toString("latin1");
    expect(head).toBe("%PDF-");
  });

  it("does not throw on Nepali text or emoji (standard fonts only)", async () => {
    const pdf = await buildInvoicePdf(
      makeOrder({
        items: [
          {
            name_en: "वाई वाई चिकन 🍜",
            unit: "1 pc",
            price: 20,
            qty: 1,
            lineTotal: 20,
          },
        ],
      }),
      { ...profile, shopName: "कल्की स्टोर", address: "काठमाडौं" }
    );
    expect(pdf.byteLength).toBeGreaterThan(1000);
  });

  it("handles a long order across pages", async () => {
    const items = Array.from({ length: 80 }, (_, index) => ({
      name_en: `Long product name number ${index + 1} for page overflow testing`,
      unit: "1 kg",
      price: 100,
      qty: 1,
      lineTotal: 100,
    }));
    const pdf = await buildInvoicePdf(
      makeOrder({ items, itemsTotal: 8000, total: 8030 }),
      profile
    );
    expect(pdf.byteLength).toBeGreaterThan(1000);
  });
});
