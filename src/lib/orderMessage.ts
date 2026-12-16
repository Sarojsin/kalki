/**
 * Single source of truth for every order notification.
 *
 * Pure module: no env access, no database, no network, no side effects.
 * Every channel (Telegram, email, WhatsApp) renders from this builder so the
 * content can never drift between channels.
 */

export type OrderEvent =
  | "created"
  | "payment_submitted"
  | "payment_verified"
  | "payment_rejected";

export interface MessageOrderItem {
  name_en: string;
  name_ne?: string;
  unit: string;
  price: number;
  qty: number;
  lineTotal: number;
}

export interface MessageOrder {
  _id: string;
  orderNumber: string;
  customer: {
    name: string;
    phone: string;
    note?: string;
    address?: string;
  };
  items: MessageOrderItem[];
  itemsTotal: number;
  deliveryDistanceKm: number;
  deliveryFee: number;
  total: number;
  location: { lat: number; lng: number };
  paymentMethod: "cod" | "qr";
  paymentStatus: string;
  paymentQrUsed?: { label_en: string; label_ne?: string } | null;
  transactionId?: string | null;
  status: string;
  createdAt: Date | string;
}

export interface StoreProfileInfo {
  shopName: string;
  phone?: string;
  address?: string;
  panVat?: string;
}

export interface BuildOptions {
  appUrl?: string;
  locale?: "en" | "ne";
  storeProfile?: StoreProfileInfo;
}

type Block =
  | { type: "heading"; text: string }
  | { type: "line"; label?: string; value: string }
  | { type: "link"; label: string; url: string }
  | { type: "divider" };

interface Section {
  key: string;
  blocks: Block[];
}

export interface BuiltMessage {
  sections: Section[];
  telegramHtml: string;
  telegramChunks: string[];
  emailSubject: string;
  emailHtml: string;
  emailText: string;
  whatsappFull: string;
  whatsappCompact: string;
}

const TELEGRAM_LIMIT = 3800; // safety margin under Telegram's 4096 hard limit
const WHATSAPP_FULL_LIMIT = 1800;
const WHATSAPP_COMPACT_ITEMS = 10;

const EVENT_HEADINGS: Record<OrderEvent, string> = {
  created: "🛒 New Order",
  payment_submitted: "💳 Payment Submitted",
  payment_verified: "✅ Payment Verified",
  payment_rejected: "❌ Payment Rejected",
};

const EVENT_SUBJECTS: Record<OrderEvent, string> = {
  created: "New order",
  payment_submitted: "Payment submitted",
  payment_verified: "Payment verified",
  payment_rejected: "Payment rejected",
};

/* ------------------------------------------------------------------ */
/* Formatting helpers                                                  */
/* ------------------------------------------------------------------ */

export function formatRs(amount: number): string {
  return `Rs ${new Intl.NumberFormat("en-IN").format(Math.round(amount))}`;
}

export function formatKathmanduTime(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kathmandu",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "00";

  return `${get("year")}-${get("month")}-${get("day")} ${get(
    "hour"
  )}:${get("minute")} NPT`;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeAttr(value: string): string {
  return escapeHtml(value).replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function mapsUrl(location: { lat: number; lng: number }): string {
  return `https://maps.google.com/?q=${location.lat},${location.lng}`;
}

/* ------------------------------------------------------------------ */
/* Payment wording                                                     */
/* ------------------------------------------------------------------ */

interface PaymentSummary {
  method: string;
  status: string;
}

/**
 * One description of the payment state for every channel.
 *
 * A cash-on-delivery order can still be paid online before it is delivered, so
 * the wording has to follow `paymentStatus` rather than `paymentMethod` alone -
 * otherwise the shop and the rider read "Payment on delivery" for an order that
 * was already settled online.
 */
function paymentSummary(order: MessageOrder): PaymentSummary {
  if (order.paymentMethod === "cod") {
    switch (order.paymentStatus) {
      case "submitted":
        return {
          method: "Cash on Delivery (online payment sent)",
          status: "Awaiting verification",
        };
      case "verified":
        return { method: "Paid online", status: "Verified - do not collect cash" };
      case "rejected":
        return {
          method: "Cash on Delivery",
          status: "Online payment rejected - collect cash",
        };
      default:
        return { method: "Cash on Delivery", status: "Payment on delivery" };
    }
  }

  const qr = order.paymentQrUsed?.label_en;
  return {
    method: qr ? `QR Online (${qr})` : "QR Online",
    status: order.paymentStatus.replace(/_/g, " "),
  };
}

/* ------------------------------------------------------------------ */
/* Section model                                                       */
/* ------------------------------------------------------------------ */

function buildSections(
  order: MessageOrder,
  event: OrderEvent,
  options: BuildOptions
): Section[] {
  const sections: Section[] = [];

  const shop = options.storeProfile;
  if (shop?.shopName) {
    const shopBlocks: Block[] = [
      { type: "heading", text: `🧾 ${shop.shopName}` },
    ];
    if (shop.address) {
      shopBlocks.push({ type: "line", value: shop.address });
    }
    if (shop.phone) {
      shopBlocks.push({ type: "line", label: "Phone", value: shop.phone });
    }
    if (shop.panVat) {
      shopBlocks.push({ type: "line", label: "PAN/VAT", value: shop.panVat });
    }
    shopBlocks.push({ type: "divider" });
    sections.push({ key: "shop", blocks: shopBlocks });
  }

  sections.push({
    key: "header",
    blocks: [
      { type: "heading", text: `${EVENT_HEADINGS[event]} — ${order.orderNumber}` },
    ],
  });

  const customer: Block[] = [
    { type: "line", label: "Name", value: order.customer.name },
    { type: "line", label: "Phone", value: order.customer.phone },
  ];
  if (order.customer.address) {
    customer.push({
      type: "line",
      label: "Address",
      value: order.customer.address,
    });
  }
  if (order.customer.note) {
    customer.push({ type: "line", label: "Note", value: order.customer.note });
  }
  sections.push({ key: "customer", blocks: customer });

  const itemBlocks: Block[] = order.items.map((item) => ({
    type: "line",
    value: `• ${item.name_en} (${item.unit}) × ${item.qty}${
      item.qty > 1 ? ` @ ${formatRs(item.price)}` : ""
    } — ${formatRs(item.lineTotal)}`,
  }));
  sections.push({ key: "items", blocks: itemBlocks });

  const summary = paymentSummary(order);
  const payment: Block[] = [
    { type: "line", label: "Method", value: summary.method },
    { type: "line", label: "Status", value: summary.status },
  ];
  if (order.transactionId) {
    payment.push({
      type: "line",
      label: "Transaction ID",
      value: order.transactionId,
    });
  }
  payment.push({
    type: "line",
    label: "Items total",
    value: formatRs(order.itemsTotal),
  });
  payment.push({
    type: "line",
    label: "Delivery",
    value: `${formatRs(order.deliveryFee)} (${order.deliveryDistanceKm.toFixed(
      1
    )} km)`,
  });
  payment.push({ type: "line", label: "Grand total", value: formatRs(order.total) });
  sections.push({ key: "payment", blocks: payment });

  sections.push({
    key: "delivery",
    blocks: [
      { type: "link", label: "Map", url: mapsUrl(order.location) },
      {
        type: "line",
        label: "Placed",
        value: formatKathmanduTime(order.createdAt),
      },
    ],
  });

  if (options.appUrl) {
    sections.push({
      key: "footer",
      blocks: [
        {
          type: "link",
          label: "Open in dashboard",
          url: `${options.appUrl.replace(/\/$/, "")}/admin/orders/${order._id}`,
        },
      ],
    });
  }

  return sections;
}

/* ------------------------------------------------------------------ */
/* Renderers                                                           */
/* ------------------------------------------------------------------ */

function renderText(blocks: Block[]): string {
  return blocks
    .map((block) => {
      switch (block.type) {
        case "heading":
          return block.text;
        case "line":
          return block.label ? `${block.label}: ${block.value}` : block.value;
        case "link":
          return `${block.label}: ${block.url}`;
        case "divider":
          return "────────────";
      }
    })
    .join("\n");
}

function renderTelegramHtml(blocks: Block[]): string {
  return blocks
    .map((block) => {
      switch (block.type) {
        case "heading":
          return `<b>${escapeHtml(block.text)}</b>`;
        case "line":
          return block.label
            ? `<b>${escapeHtml(block.label)}:</b> ${escapeHtml(block.value)}`
            : escapeHtml(block.value);
        case "link":
          return `<a href="${escapeAttr(block.url)}">${escapeHtml(
            block.label
          )}</a>`;
        case "divider":
          return "────────────";
      }
    })
    .join("\n");
}

function renderEmailHtml(blocks: Block[]): string {
  return blocks
    .map((block) => {
      switch (block.type) {
        case "heading":
          return `<h2 style="margin:16px 0 8px;font-size:16px;">${escapeHtml(
            block.text
          )}</h2>`;
        case "line":
          return block.label
            ? `<p style="margin:2px 0;"><strong>${escapeHtml(
                block.label
              )}:</strong> ${escapeHtml(block.value)}</p>`
            : `<p style="margin:2px 0;">${escapeHtml(block.value)}</p>`;
        case "link":
          return `<p style="margin:2px 0;"><a href="${escapeAttr(
            block.url
          )}">${escapeHtml(block.label)}</a></p>`;
        case "divider":
          return `<hr style="border:none;border-top:1px solid #e5e7eb;margin:12px 0;" />`;
      }
    })
    .join("\n");
}

/* ------------------------------------------------------------------ */
/* Telegram chunking — by section, never mid-tag                       */
/* ------------------------------------------------------------------ */

function chunkSections(
  sections: Section[],
  limit = TELEGRAM_LIMIT
): string[] {
  const chunks: string[] = [];

  for (const section of sections) {
    const rendered = renderTelegramHtml(section.blocks);

    if (rendered.length <= limit) {
      appendChunk(chunks, rendered, limit);
      continue;
    }

    // Oversized section: split block-by-block, keeping each line valid HTML.
    for (const block of section.blocks) {
      const line = renderTelegramHtml([block]);
      if (line.length > limit) {
        // Last resort: hard split on a safe boundary.
        for (let i = 0; i < line.length; i += limit) {
          chunks.push(line.slice(i, i + limit));
        }
      } else {
        appendChunk(chunks, line, limit);
      }
    }
  }

  return chunks.length > 0 ? chunks : [""];
}

function appendChunk(chunks: string[], block: string, limit: number) {
  if (chunks.length === 0) {
    chunks.push(block);
    return;
  }
  const lastIndex = chunks.length - 1;
  const last = chunks[lastIndex]!;
  if (last.length + 2 + block.length <= limit) {
    chunks[lastIndex] = `${last}\n\n${block}`;
  } else {
    chunks.push(block);
  }
}

/* ------------------------------------------------------------------ */
/* WhatsApp                                                            */
/* ------------------------------------------------------------------ */

function truncate(value: string, max: number): string {
  return value.length <= max ? value : `${value.slice(0, max - 1)}…`;
}

function renderWhatsApp(
  order: MessageOrder,
  event: OrderEvent,
  compact: boolean,
  maxItems: number = WHATSAPP_COMPACT_ITEMS
): string {
  const header =
    event === "created"
      ? `My order — ${order.orderNumber}`
      : `${EVENT_HEADINGS[event]} — ${order.orderNumber}`;

  const lines: string[] = [header, ""];
  lines.push(`Name: ${order.customer.name}`);
  lines.push(`Phone: ${order.customer.phone}`);
  if (order.customer.address) {
    lines.push(
      `Address: ${
        compact ? truncate(order.customer.address, 80) : order.customer.address
      }`
    );
  }
  if (!compact && order.customer.note) {
    lines.push(`Note: ${order.customer.note}`);
  }

  lines.push("", "*Items*");
  const shown = compact ? order.items.slice(0, maxItems) : order.items;
  for (const item of shown) {
    const name = compact ? truncate(item.name_en, 30) : item.name_en;
    lines.push(
      `• ${name} (${item.unit}) × ${item.qty} — ${formatRs(item.lineTotal)}`
    );
  }
  if (compact && order.items.length > shown.length) {
    lines.push(`… +${order.items.length - shown.length} more items`);
  }

  lines.push("", "*Payment*");
  const payment = paymentSummary(order);
  lines.push(`Method: ${payment.method}`);
  if (order.paymentMethod === "cod" && order.paymentStatus !== "not_required") {
    lines.push(`Status: ${payment.status}`);
  }
  lines.push(`Items total: ${formatRs(order.itemsTotal)}`);
  lines.push(
    `Delivery: ${formatRs(order.deliveryFee)} (${order.deliveryDistanceKm.toFixed(1)} km)`
  );
  lines.push(`Grand total: ${formatRs(order.total)}`);
  if (!compact && order.transactionId) {
    lines.push(`Transaction ID: ${order.transactionId}`);
  }

  lines.push("", "*Delivery*");
  lines.push(`Map: ${mapsUrl(order.location)}`);
  lines.push(`Placed: ${formatKathmanduTime(order.createdAt)}`);

  return lines.join("\n");
}

/* ------------------------------------------------------------------ */
/* Customer-facing WhatsApp message                                    */
/* ------------------------------------------------------------------ */

const CUSTOMER_WHATSAPP_LIMIT = 1800;

/**
 * Coordinates are optional: an order can exist without a pin, and a broken
 * pair must not produce a maps link pointing at the Gulf of Guinea (0, 0).
 */
function hasUsableCoords(
  location?: { lat: number; lng: number } | null
): boolean {
  const lat = location?.lat;
  const lng = location?.lng;
  if (typeof lat !== "number" || typeof lng !== "number") return false;
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat !== 0 &&
    lng !== 0 &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}

/**
 * The message a customer sends to the shop from the order confirmation page.
 *
 * English on purpose: the shop owner reads it, whichever storefront locale the
 * customer used. Every value comes from the stored order (never from the
 * browser) and prices use the same `Rs` formatter as the bill, so the two can
 * never disagree.
 */
export function buildCustomerWhatsAppMessage(order: MessageOrder): string {
  const render = (maxItems: number): string => {
    const lines: string[] = ["NEW GROCERY ORDER", ""];
    lines.push(`Order ID: #${order.orderNumber}`, "");

    lines.push("Customer Details:");
    lines.push(`Name: ${order.customer.name}`);
    lines.push(`Phone: ${order.customer.phone}`, "");

    const address = order.customer.address?.trim();
    if (address) lines.push("Delivery Address:", address, "");

    lines.push("Order Items:");
    const shown = order.items.slice(0, Math.max(0, maxItems));
    shown.forEach((item, index) => {
      const unit = item.unit?.trim();
      lines.push(
        `${index + 1}. ${unit ? `${item.name_en} (${unit})` : item.name_en}`
      );
      lines.push(`   Quantity: ${item.qty}`);
      // One unit reads better as the line total; several units need the unit
      // price so the shop can check the arithmetic.
      lines.push(
        `   Price: ${
          item.qty > 1
            ? `${formatRs(item.price)} each`
            : formatRs(item.lineTotal)
        }`
      );
    });

    const hidden = order.items.length - shown.length;
    if (hidden > 0) {
      lines.push(`… +${hidden} more item${hidden === 1 ? "" : "s"}`);
    }

    lines.push("");
    lines.push("------------------------");
    lines.push(`Subtotal: ${formatRs(order.itemsTotal)}`);
    lines.push(`Delivery Charge: ${formatRs(order.deliveryFee)}`);
    lines.push(`Total Amount: ${formatRs(order.total)}`);
    lines.push("");
    lines.push(`Payment Method: ${paymentSummary(order).method}`);

    if (hasUsableCoords(order.location)) {
      lines.push("", `Map: ${mapsUrl(order.location)}`);
    }

    lines.push("", "Please confirm this order.");
    return lines.join("\n");
  };

  const full = render(order.items.length);
  if (full.length <= CUSTOMER_WHATSAPP_LIMIT) return full;

  // Long orders: drop items from the end before the totals, so the shop always
  // sees the amount to collect even when the catalogue list is summarised.
  for (let max = order.items.length - 1; max >= 0; max--) {
    const candidate = render(max);
    if (candidate.length <= CUSTOMER_WHATSAPP_LIMIT) return candidate;
  }
  return render(0);
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

export function buildOrderMessage(
  order: MessageOrder,
  event: OrderEvent,
  options: BuildOptions = {}
): BuiltMessage {
  const sections = buildSections(order, event, options);

  const telegramChunks = chunkSections(sections);
  const emailBlocks = sections.flatMap((section) => [
    { type: "divider" } as Block,
    ...section.blocks,
  ]);

  const whatsappFull = renderWhatsApp(order, event, false);

  let whatsappCompact = whatsappFull;
  if (whatsappFull.length > WHATSAPP_FULL_LIMIT) {
    for (let count = WHATSAPP_COMPACT_ITEMS; count >= 3; count--) {
      const candidate = renderWhatsApp(order, event, true, count);
      whatsappCompact = candidate;
      if (candidate.length <= WHATSAPP_FULL_LIMIT) break;
    }
  }

  return {
    sections,
    telegramHtml: telegramChunks.join("\n\n"),
    telegramChunks,
    emailSubject: `${EVENT_SUBJECTS[event]} — ${order.orderNumber} (${formatRs(
      order.total
    )})`,
    emailHtml: `<div style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;font-size:14px;color:#111827;max-width:560px;">${renderEmailHtml(
      emailBlocks
    )}</div>`,
    emailText: sections
      .map((section) => renderText(section.blocks))
      .join("\n\n"),
    whatsappFull,
    whatsappCompact,
  };
}
