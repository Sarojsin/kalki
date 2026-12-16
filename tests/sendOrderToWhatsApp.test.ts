import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import SendOrderToWhatsApp from "@/components/order/SendOrderToWhatsApp";

const labels = {
  href: "https://wa.me/9779812345678?text=NEW%20GROCERY%20ORDER",
  label: "Send order details on WhatsApp",
  hint: "Your order is already placed. You can also send the details to the store on WhatsApp.",
  pressSend: "WhatsApp will open with your order details. Press Send there to send them.",
  unavailable:
    "WhatsApp sending is not set up right now. Your order is placed and the store has been notified.",
};

describe("SendOrderToWhatsApp", () => {
  it("renders a plain, safely-scoped link when a number is configured", () => {
    const html = renderToStaticMarkup(createElement(SendOrderToWhatsApp, labels));

    expect(html).toContain(`href="${labels.href}"`);
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain(labels.label);
    expect(html).toContain(labels.hint);
    expect(html).toContain(labels.pressSend);
    expect(html).not.toContain(labels.unavailable);
  });

  it("never runs script: the handoff is an anchor, not a redirect", () => {
    const html = renderToStaticMarkup(createElement(SendOrderToWhatsApp, labels));

    expect(html).not.toContain("<script");
    expect(html.toLowerCase()).not.toContain("window.open");
    expect(html.toLowerCase()).not.toContain("location.href");
    expect(html.toLowerCase()).not.toContain("onclick");
  });

  it("explains itself and keeps the order when WhatsApp is not configured", () => {
    const html = renderToStaticMarkup(
      createElement(SendOrderToWhatsApp, { ...labels, href: null })
    );

    expect(html).toContain(labels.unavailable);
    expect(html).not.toContain("<a ");
    expect(html).not.toContain("wa.me");
  });
});
