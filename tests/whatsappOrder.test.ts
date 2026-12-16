import { describe, expect, it } from "vitest";
import {
  normalizeWhatsAppNumber,
  whatsappOrderHref,
} from "@/lib/chatLinks";
import {
  buildCustomerWhatsAppMessage,
  type MessageOrder,
} from "@/lib/orderMessage";

function makeOrder(overrides: Partial<MessageOrder> = {}): MessageOrder {
  return {
    _id: "64b000000000000000000001",
    orderNumber: "ORD-2026-0007",
    customer: {
      name: "Ram Sharma",
      phone: "9820243416",
      address: "House 12, Baneshwor, Kathmandu",
    },
    items: [
      {
        name_en: "Kacho Badam",
        unit: "100 g",
        price: 30,
        qty: 2,
        lineTotal: 60,
      },
      {
        name_en: "Nepal Gas 14.2 kg Cylinder",
        unit: "1 cylinder",
        price: 1910,
        qty: 1,
        lineTotal: 1910,
      },
    ],
    itemsTotal: 1970,
    deliveryDistanceKm: 3.4,
    deliveryFee: 50,
    total: 2020,
    location: { lat: 27.7012, lng: 85.321 },
    paymentMethod: "cod",
    paymentStatus: "not_required",
    status: "new",
    createdAt: new Date("2026-12-16T09:15:00Z"),
    ...overrides,
  };
}

/** Pulls the `text` parameter back out of a wa.me link. */
function messageFromHref(href: string): string {
  const url = new URL(href);
  return url.searchParams.get("text") ?? "";
}

describe("normalizeWhatsAppNumber", () => {
  it("accepts a local Nepali mobile number", () => {
    expect(normalizeWhatsAppNumber("9812345678")).toBe("9779812345678");
  });

  it("accepts the same number with a country code, spaces and dashes", () => {
    expect(normalizeWhatsAppNumber("+977 98-1234-5678")).toBe("9779812345678");
    expect(normalizeWhatsAppNumber("977 9812345678")).toBe("9779812345678");
    expect(normalizeWhatsAppNumber("(977) 9812345678")).toBe("9779812345678");
  });

  it("matches the number currently configured for the shop", () => {
    expect(normalizeWhatsAppNumber("9779820243416")).toBe("9779820243416");
  });

  it("returns null when nothing is configured", () => {
    expect(normalizeWhatsAppNumber("")).toBeNull();
    expect(normalizeWhatsAppNumber("   ")).toBeNull();
    expect(normalizeWhatsAppNumber(undefined)).toBeNull();
    expect(normalizeWhatsAppNumber(null)).toBeNull();
  });

  it("returns null instead of guessing at a plausible-looking number", () => {
    expect(normalizeWhatsAppNumber("12345")).toBeNull();
    expect(normalizeWhatsAppNumber("977123")).toBeNull();
    expect(normalizeWhatsAppNumber("981234567")).toBeNull(); // one digit short
    expect(normalizeWhatsAppNumber("98123456789")).toBeNull(); // one digit long
    expect(normalizeWhatsAppNumber("+1 555 123 4567")).toBeNull();
    expect(normalizeWhatsAppNumber("abcdefghij")).toBeNull();
  });
});

describe("whatsappOrderHref", () => {
  it("returns null when the shop number is unusable", () => {
    expect(whatsappOrderHref("", "hello")).toBeNull();
    expect(whatsappOrderHref("12345", "hello")).toBeNull();
    expect(whatsappOrderHref(null, "hello")).toBeNull();
  });

  it("targets the normalised number and encodes the message", () => {
    const href = whatsappOrderHref("+977 9812345678", "A & B #1 / 100%");
    expect(href).not.toBeNull();
    expect(href!.startsWith("https://wa.me/9779812345678?text=")).toBe(true);
    expect(messageFromHref(href!)).toBe("A & B #1 / 100%");
  });
});

describe("buildCustomerWhatsAppMessage", () => {
  it("renders a multi-item order exactly as the shop should read it", () => {
    expect(buildCustomerWhatsAppMessage(makeOrder())).toBe(
      [
        "NEW GROCERY ORDER",
        "",
        "Order ID: #ORD-2026-0007",
        "",
        "Customer Details:",
        "Name: Ram Sharma",
        "Phone: 9820243416",
        "",
        "Delivery Address:",
        "House 12, Baneshwor, Kathmandu",
        "",
        "Order Items:",
        "1. Kacho Badam (100 g)",
        "   Quantity: 2",
        "   Price: Rs 30 each",
        "2. Nepal Gas 14.2 kg Cylinder (1 cylinder)",
        "   Quantity: 1",
        "   Price: Rs 1,910",
        "",
        "------------------------",
        "Subtotal: Rs 1,970",
        "Delivery Charge: Rs 50",
        "Total Amount: Rs 2,020",
        "",
        "Payment Method: Cash on Delivery",
        "",
        "Map: https://maps.google.com/?q=27.7012,85.321",
        "",
        "Please confirm this order.",
      ].join("\n")
    );
  });

  it("renders a single-item order", () => {
    const text = buildCustomerWhatsAppMessage(
      makeOrder({
        items: [
          {
            name_en: "Sundar Soan Papdi",
            unit: "500 g",
            price: 250,
            qty: 1,
            lineTotal: 250,
          },
        ],
        itemsTotal: 250,
        deliveryFee: 50,
        total: 300,
      })
    );

    expect(text).toContain("1. Sundar Soan Papdi (500 g)\n   Quantity: 1\n   Price: Rs 250");
    expect(text).toContain("Subtotal: Rs 250");
    expect(text).toContain("Total Amount: Rs 300");
    expect(text).not.toContain("more item");
  });

  it("keeps characters that would otherwise break a message", () => {
    const text = buildCustomerWhatsAppMessage(
      makeOrder({
        customer: {
          name: "Ram & Sita <Sharma>",
          phone: "9820243416",
          address: "40% off lane, Block #3 / Ward 7?",
        },
      })
    );

    expect(text).toContain("Name: Ram & Sita <Sharma>");
    expect(text).toContain("40% off lane, Block #3 / Ward 7?");
  });

  it("keeps a Nepali address intact", () => {
    const text = buildCustomerWhatsAppMessage(
      makeOrder({
        customer: {
          name: "सीता शर्मा",
          phone: "9820243416",
          address: "बानेश्वर, काठमाडौं — घर नं १२",
        },
      })
    );

    expect(text).toContain("Name: सीता शर्मा");
    expect(text).toContain("बानेश्वर, काठमाडौं — घर नं १२");
  });

  it("survives a round trip through the URL", () => {
    const order = makeOrder({
      customer: {
        name: "सीता शर्मा & Co.",
        phone: "9820243416",
        address: "Kathmandu #1 / 100%",
      },
    });
    const href = whatsappOrderHref("9812345678", buildCustomerWhatsAppMessage(order));

    expect(href).not.toBeNull();
    expect(messageFromHref(href!)).toBe(buildCustomerWhatsAppMessage(order));
  });

  it("follows the payment state rather than the chosen method", () => {
    expect(
      buildCustomerWhatsAppMessage(makeOrder({ paymentStatus: "verified" }))
    ).toContain("Payment Method: Paid online");

    expect(
      buildCustomerWhatsAppMessage(
        makeOrder({ paymentMethod: "qr", paymentQrUsed: { label_en: "eSewa" } })
      )
    ).toContain("Payment Method: QR Online (eSewa)");
  });

  it("omits the address block when no address was given", () => {
    const text = buildCustomerWhatsAppMessage(
      makeOrder({
        customer: { name: "Ram Sharma", phone: "9820243416", address: "   " },
      })
    );

    expect(text).not.toContain("Delivery Address:");
  });

  it("omits the map link when the coordinates are missing or unusable", () => {
    const cases: unknown[] = [
      null,
      undefined,
      { lat: 0, lng: 0 },
      { lat: Number.NaN, lng: 85.3 },
      { lat: "27.7", lng: "85.3" },
      { lat: 120, lng: 85.3 },
    ];

    for (const location of cases) {
      const text = buildCustomerWhatsAppMessage(
        makeOrder({ location: location as MessageOrder["location"] })
      );
      expect(text).not.toContain("Map:");
      // The amount to collect must still be there.
      expect(text).toContain("Total Amount: Rs 2,020");
    }
  });

  it("summarises a long order without losing the totals", () => {
    const items = Array.from({ length: 120 }, (_, index) => ({
      name_en: `Bulk grocery item number ${index + 1} with a long name`,
      unit: "1 kg",
      price: 100,
      qty: 2,
      lineTotal: 200,
    }));

    const text = buildCustomerWhatsAppMessage(
      makeOrder({
        items,
        itemsTotal: 24_000,
        deliveryFee: 100,
        total: 24_100,
      })
    );

    expect(text.length).toBeLessThanOrEqual(1800);
    expect(text).toMatch(/… \+\d+ more items/);
    expect(text).toContain("Total Amount: Rs 24,100");
    expect(text).toContain("Please confirm this order.");
  });

  it("still produces a usable message for an order with no items", () => {
    const text = buildCustomerWhatsAppMessage(
      makeOrder({ items: [], itemsTotal: 0, deliveryFee: 0, total: 0 })
    );

    expect(text).toContain("Order ID: #ORD-2026-0007");
    expect(text).toContain("Total Amount: Rs 0");
  });
});
