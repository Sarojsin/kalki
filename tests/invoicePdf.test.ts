import { describe, expect, it } from "vitest";
import zlib from "node:zlib";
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
  googleMapsUrl: "",
  facebookUrl: "",
  instagramUrl: "",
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
        name_ne: "à¤µà¤¾à¤ˆ à¤µà¤¾à¤ˆ à¤šà¤¿à¤•à¤¨",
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
  // 1x1 PNG; the invoice only needs a valid embedded image, not a scannable one.
  const TINY_PNG =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

  function rawText(pdf: Uint8Array): string {
    return Buffer.from(pdf).toString("latin1");
  }

  /**
   * pdf-lib deflates every content stream and writes text as hex strings
   * (`<48656c6c6f> Tj`), so neither the raw bytes nor the inflated stream is
   * readable on its own. Inflate, then decode every drawn string.
   */
  function pdfText(pdf: Uint8Array): string {
    const raw = rawText(pdf);
    const streams = [...raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)];
    let content = "";
    for (const stream of streams) {
      try {
        content += zlib
          .inflateSync(Buffer.from(stream[1]!, "latin1"))
          .toString("latin1");
      } catch {
        // Uncompressed or non-text stream; nothing to read.
      }
    }

    const parts: string[] = [];
    for (const match of content.matchAll(/<([0-9A-Fa-f]+)>\s*Tj/g)) {
      parts.push(Buffer.from(match[1]!, "hex").toString("latin1"));
    }
    return parts.join("\n");
  }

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
            name_en: "à¤µà¤¾à¤ˆ à¤µà¤¾à¤ˆ à¤šà¤¿à¤•à¤¨ ðŸœ",
            unit: "1 pc",
            price: 20,
            qty: 1,
            lineTotal: 20,
          },
        ],
      }),
      { ...profile, shopName: "à¤•à¤²à¥à¤•à¥€ à¤¸à¥à¤Ÿà¥‹à¤°", address: "à¤•à¤¾à¤ à¤®à¤¾à¤¡à¥Œà¤‚" }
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

  it("prints the shop QR on an unpaid cash-on-delivery bill", async () => {
    const pdf = await buildInvoicePdf(makeOrder(), profile, {
      qrs: [
        {
          label: "eSewa",
          imageUrl: TINY_PNG,
          accountDetails: "9800000000",
        },
      ],
    });
    const text = pdfText(pdf);
    expect(text).toContain("Pay Rs 90 online (optional)");
    expect(text).toContain("Cash on delivery is also accepted.");
    expect(text).toContain("eSewa");
    expect(text).toContain("9800000000");
    expect(text).not.toContain("DO NOT COLLECT CASH");
  });

  it("replaces the QR with a warning once the cash order was paid online", async () => {
    const pdf = await buildInvoicePdf(
      makeOrder({ paymentStatus: "verified", transactionId: "ABC123" }),
      profile,
      { qrs: [{ label: "eSewa", imageUrl: TINY_PNG }] }
    );
    const text = pdfText(pdf);
    expect(text).toContain("PAID ONLINE - DO NOT COLLECT CASH");
    expect(text).toContain("ABC123");
    // No point inviting a second payment.
    expect(text).not.toContain("online (optional)");
  });

  it("keeps the payment details when the QR image cannot be fetched", async () => {
    const pdf = await buildInvoicePdf(makeOrder(), profile, {
      qrs: [
        {
          label: "Khalti",
          imageUrl: "http://127.0.0.1:9/qr.png",
          accountDetails: "kalki@khalti",
        },
      ],
      qrTimeoutMs: 500,
    });
    const text = pdfText(pdf);
    expect(text).toContain("Khalti - QR image unavailable");
    expect(text).toContain("kalki@khalti");
    expect(Buffer.from(pdf.slice(0, 5)).toString("latin1")).toBe("%PDF-");
  });

  it("states that cash is due on delivery for an unpaid cash order", async () => {
    const pdf = await buildInvoicePdf(makeOrder(), profile);
    expect(pdfText(pdf)).toContain("Cash due on delivery");
  });
});
