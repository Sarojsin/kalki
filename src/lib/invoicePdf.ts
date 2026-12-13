import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFImage,
  type PDFPage,
} from "pdf-lib";
import type { MessageOrder } from "./orderMessage";
import { formatKathmanduTime } from "./orderMessage";
import type { StoreProfileInput } from "./validation";

const PAGE_WIDTH = 595.28; // A4
const PAGE_HEIGHT = 841.89;
const MARGIN = 50;

const DARK = rgb(0.07, 0.09, 0.13);
const GRAY = rgb(0.42, 0.45, 0.5);
const LIGHT = rgb(0.9, 0.91, 0.93);
const GREEN = rgb(0.02, 0.47, 0.34);
const QR_BOX = 104;

export interface InvoiceQr {
  label: string;
  imageUrl: string;
  accountDetails?: string;
}

export interface InvoiceOptions {
  /**
   * Active shop QR codes. They are printed only while the bill is unpaid, and
   * always resolved from current settings - a freshly generated bill therefore
   * carries the QR the admin has now, not the one that existed at checkout.
   */
  qrs?: InvoiceQr[];
  /** Give up on a QR image after this long so a bill is never blocked. */
  qrTimeoutMs?: number;
}

type QrImageType = "png" | "jpg";

interface QrImage {
  bytes: Uint8Array;
  type: QrImageType;
}

const QR_CACHE_TTL_MS = 10 * 60 * 1000;
const QR_CACHE_LIMIT = 8;
const qrCache = new Map<string, { image: QrImage; at: number }>();

/** Magic-byte sniff: pdf-lib can embed PNG and JPEG only. */
function sniffImageType(bytes: Uint8Array): QrImageType | null {
  if (
    bytes.length > 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "png";
  }
  if (
    bytes.length > 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "jpg";
  }
  return null;
}

/**
 * Cloudinary serves whatever format the admin uploaded (often WebP), which
 * pdf-lib cannot embed. Asking Cloudinary for a PNG avoids a decoder dependency
 * in the invoice path.
 */
function asPngUrl(url: string): string {
  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) {
    return url;
  }
  return url.replace("/upload/", "/upload/f_png/");
}

async function loadQrImage(
  url: string,
  timeoutMs: number
): Promise<QrImage | null> {
  const cached = qrCache.get(url);
  if (cached && Date.now() - cached.at < QR_CACHE_TTL_MS) return cached.image;

  try {
    let image: QrImage | null = null;

    const dataUrl = /^data:image\/(png|jpe?g);base64,(.+)$/i.exec(url);
    if (dataUrl) {
      const type: QrImageType = dataUrl[1]!.toLowerCase().startsWith("png")
        ? "png"
        : "jpg";
      image = {
        bytes: Uint8Array.from(Buffer.from(dataUrl[2]!, "base64")),
        type,
      };
    } else {
      const response = await fetch(asPngUrl(url), {
        headers: { Accept: "image/png,image/jpeg" },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (response.ok) {
        const bytes = new Uint8Array(await response.arrayBuffer());
        const type = sniffImageType(bytes);
        if (type) image = { bytes, type };
      }
    }

    if (!image) return null;

    if (qrCache.size >= QR_CACHE_LIMIT) {
      const oldest = qrCache.keys().next();
      if (!oldest.done) qrCache.delete(oldest.value);
    }
    qrCache.set(url, { image, at: Date.now() });
    return image;
  } catch {
    // A missing or slow QR must never stop an invoice from being printed.
    return null;
  }
}

/** Wraps text to a pixel width without touching the page cursor. */
function splitLines(
  text: string,
  font: PDFFont,
  size: number,
  maxWidth: number
): string[] {
  const words = safe(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function paymentStatusLabel(order: MessageOrder): string {
  if (order.paymentMethod !== "cod") {
    return order.paymentStatus.replace(/_/g, " ");
  }
  switch (order.paymentStatus) {
    case "submitted":
      return "Online payment submitted - awaiting verification";
    case "verified":
      return "Paid online - verified";
    case "rejected":
      return "Cash due on delivery (online payment rejected)";
    default:
      return "Cash due on delivery";
  }
}

/**
 * The standard PDF fonts only support WinAnsi (Latin) text. Nepali names or
 * emoji would throw, so unsupported characters become "?".
 */
function safe(text: string): string {
  return String(text ?? "")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2022/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");
}

function money(amount: number): string {
  return `Rs ${Math.round(amount).toLocaleString("en-IN")}`;
}

export async function buildInvoicePdf(
  order: MessageOrder,
  profile: StoreProfileInput,
  options: InvoiceOptions = {}
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Invoice ${order.orderNumber}`);
  doc.setAuthor(profile.shopName || "Kalki Store");
  doc.setSubject(`Invoice for order ${order.orderNumber}`);

  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  let page: PDFPage = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;

  function ensureSpace(height: number) {
    if (y - height < MARGIN) {
      page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      y = PAGE_HEIGHT - MARGIN;
    }
  }

  function textLine(
    text: string,
    options: {
      size?: number;
      bold?: boolean;
      color?: ReturnType<typeof rgb>;
      x?: number;
      right?: boolean;
      gap?: number;
    } = {}
  ) {
    const size = options.size ?? 9;
    const f = options.bold ? bold : font;
    const value = safe(text);
    const width = f.widthOfTextAtSize(value, size);
    const x = options.right
      ? PAGE_WIDTH - MARGIN - width
      : options.x ?? MARGIN;
    ensureSpace(size + (options.gap ?? 4));
    page.drawText(value, { x, y, size, font: f, color: options.color ?? DARK });
    y -= size + (options.gap ?? 4);
  }

  function wrapped(
    text: string,
    maxWidth: number,
    options: { size?: number; bold?: boolean; color?: ReturnType<typeof rgb> } = {}
  ) {
    const size = options.size ?? 9;
    const f = options.bold ? bold : font;
    const words = safe(text).split(/\s+/);
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (f.widthOfTextAtSize(candidate, size) <= maxWidth) {
        current = candidate;
      } else {
        if (current) textLine(current, { ...options, size, bold: options.bold });
        current = word;
      }
    }
    if (current) textLine(current, { ...options, size, bold: options.bold });
  }

  function rule(gap = 8) {
    ensureSpace(gap + 1);
    page.drawLine({
      start: { x: MARGIN, y },
      end: { x: PAGE_WIDTH - MARGIN, y },
      thickness: 0.7,
      color: LIGHT,
    });
    y -= gap;
  }

  // ---- Shop header --------------------------------------------------
  textLine(profile.shopName || "Kalki Store", { size: 20, bold: true });
  if (profile.address) textLine(profile.address, { color: GRAY });
  if (profile.phone) textLine(`Phone: ${profile.phone}`, { color: GRAY });
  if (profile.panVat) textLine(`PAN/VAT: ${profile.panVat}`, { color: GRAY });
  y -= 4;
  rule(12);

  // ---- Invoice meta -------------------------------------------------
  textLine("INVOICE", { size: 14, bold: true, color: GREEN });
  textLine(`Bill no: ${order.orderNumber}`, { bold: true });
  textLine(`Date: ${formatKathmanduTime(order.createdAt)}`, { color: GRAY });
  textLine(`Order status: ${order.status.replace(/_/g, " ")}`, { color: GRAY });
  y -= 4;
  rule(10);

  // ---- Customer -----------------------------------------------------
  textLine("Customer", { bold: true, size: 10 });
  textLine(order.customer.name);
  textLine(order.customer.phone);
  if (order.customer.address) wrapped(order.customer.address, 380);
  if (order.customer.note) wrapped(`Note: ${order.customer.note}`, 380, { color: GRAY });
  y -= 4;
  rule(10);

  // ---- Items table --------------------------------------------------
  const colQty = 390;
  const colRate = 465;
  const colAmount = PAGE_WIDTH - MARGIN;

  textLine("Item", { bold: true, size: 10 });
  y += 13; // back to header line for column labels
  page.drawText("Qty", { x: colQty - font.widthOfTextAtSize("Qty", 10), y, size: 10, font: bold, color: DARK });
  page.drawText("Rate", { x: colRate - font.widthOfTextAtSize("Rate", 10), y, size: 10, font: bold, color: DARK });
  page.drawText("Amount", { x: colAmount - font.widthOfTextAtSize("Amount", 10), y, size: 10, font: bold, color: DARK });
  y -= 6;
  rule(6);

  for (const item of order.items) {
    const nameLines: string[] = [];
    {
      const words = safe(item.name_en).split(/\s+/);
      let current = "";
      for (const word of words) {
        const candidate = current ? `${current} ${word}` : word;
        if (font.widthOfTextAtSize(candidate, 9) <= 280) current = candidate;
        else {
          if (current) nameLines.push(current);
          current = word;
        }
      }
      if (current) nameLines.push(current);
    }

    ensureSpace(Math.max(nameLines.length, 1) * 13 + 4);
    const rowY = y;
    nameLines.forEach((line, index) => {
      page.drawText(line, { x: MARGIN, y: rowY - index * 13, size: 9, font, color: DARK });
    });
    page.drawText(safe(`${item.unit}`), {
      x: MARGIN,
      y: rowY - nameLines.length * 13,
      size: 7.5,
      font,
      color: GRAY,
    });

    const qty = String(item.qty);
    page.drawText(qty, { x: colQty - font.widthOfTextAtSize(qty, 9), y: rowY, size: 9, font, color: DARK });
    const rate = money(item.price);
    page.drawText(rate, { x: colRate - font.widthOfTextAtSize(rate, 9), y: rowY, size: 9, font, color: DARK });
    const amount = money(item.lineTotal);
    page.drawText(amount, { x: colAmount - font.widthOfTextAtSize(amount, 9), y: rowY, size: 9, font, color: DARK });

    y = rowY - nameLines.length * 13 - 6;
  }

  y -= 2;
  rule(8);

  // ---- Totals -------------------------------------------------------
  function totalRow(label: string, value: string, boldRow = false) {
    const f = boldRow ? bold : font;
    const size = boldRow ? 11 : 9;
    ensureSpace(size + 6);
    page.drawText(safe(label), { x: 320, y, size, font: f, color: DARK });
    page.drawText(safe(value), {
      x: colAmount - f.widthOfTextAtSize(safe(value), size),
      y,
      size,
      font: f,
      color: DARK,
    });
    y -= size + 6;
  }

  totalRow("Items total", money(order.itemsTotal));
  totalRow(
    `Delivery (${order.deliveryDistanceKm.toFixed(1)} km)`,
    money(order.deliveryFee)
  );
  rule(4);
  totalRow("Grand total", money(order.total), true);

  y -= 6;
  rule(10);

  // ---- Payment ------------------------------------------------------
  const isCod = order.paymentMethod === "cod";
  const onlineSettled =
    order.paymentStatus === "submitted" || order.paymentStatus === "verified";

  textLine("Payment", { bold: true, size: 10 });
  textLine(
    isCod
      ? "Method: Cash on delivery"
      : `Method: QR online${order.paymentQrUsed?.label_en ? ` (${order.paymentQrUsed.label_en})` : ""}`
  );
  textLine(`Status: ${paymentStatusLabel(order)}`, {
    color: order.paymentStatus === "verified" ? GREEN : GRAY,
    bold: onlineSettled,
  });
  if (order.transactionId) {
    textLine(`Transaction ID: ${order.transactionId}`, { color: GRAY });
  }

  // A settled cash bill must shout, because the failure mode is a rider
  // collecting cash from a customer who already paid online.
  if (isCod && onlineSettled) {
    y -= 4;
    ensureSpace(56);
    const boxTop = y;
    page.drawRectangle({
      x: MARGIN,
      y: boxTop - 44,
      width: PAGE_WIDTH - MARGIN * 2,
      height: 44,
      color: rgb(0.94, 0.98, 0.95),
      borderColor: GREEN,
      borderWidth: 1,
    });
    page.drawText("PAID ONLINE - DO NOT COLLECT CASH", {
      x: MARGIN + 12,
      y: boxTop - 18,
      size: 11,
      font: bold,
      color: GREEN,
    });
    page.drawText(
      "This bill was settled online. The rider must not take cash for it.",
      { x: MARGIN + 12, y: boxTop - 33, size: 8, font, color: GRAY }
    );
    y = boxTop - 54;
  }

  const qrCandidates = (options.qrs ?? [])
    .filter((qr) => qr.imageUrl.trim() !== "" && qr.label.trim() !== "")
    .slice(0, 2);
  const showQr =
    qrCandidates.length > 0 &&
    order.status !== "cancelled" &&
    !onlineSettled;

  if (showQr) {
    y -= 2;
    textLine(
      isCod
        ? `Pay ${money(order.total)} online (optional)`
        : `Pay ${money(order.total)} to confirm this order`,
      { bold: true, size: 10 }
    );
    textLine(
      isCod
        ? "Or pay cash when the order arrives."
        : "Scan the QR, then submit the transaction ID on your order page.",
      { size: 8, color: GRAY }
    );

    const loaded = await Promise.all(
      qrCandidates.map(async (qr) => ({
        qr,
        image: await loadQrImage(qr.imageUrl, options.qrTimeoutMs ?? 6000),
      }))
    );

    for (const { qr, image } of loaded) {
      let embedded: PDFImage | null = null;
      if (image) {
        try {
          embedded =
            image.type === "png"
              ? await doc.embedPng(image.bytes)
              : await doc.embedJpg(image.bytes);
        } catch {
          embedded = null;
        }
      }

      if (!embedded) {
        // Keep the human-readable half of the payment details even when the
        // image cannot be fetched.
        textLine(`${qr.label} - QR image unavailable`, { size: 9 });
        if (qr.accountDetails) {
          textLine(qr.accountDetails, { size: 8, color: GRAY });
        }
        continue;
      }

      ensureSpace(QR_BOX + 12);
      const scale = Math.min(
        QR_BOX / embedded.width,
        QR_BOX / embedded.height
      );
      const width = embedded.width * scale;
      const height = embedded.height * scale;
      const textX = MARGIN + QR_BOX + 14;
      const maxWidth = PAGE_WIDTH - MARGIN - textX;

      page.drawImage(embedded, { x: MARGIN, y: y - height, width, height });
      page.drawText(safe(qr.label), {
        x: textX,
        y: y - 12,
        size: 10,
        font: bold,
        color: DARK,
      });

      let lineY = y - 27;
      if (qr.accountDetails) {
        for (const line of splitLines(qr.accountDetails, font, 8, maxWidth)) {
          page.drawText(line, { x: textX, y: lineY, size: 8, font, color: GRAY });
          lineY -= 11;
        }
      }
      page.drawText(
        isCod ? "Cash on delivery is also accepted." : "Payment confirms the order.",
        { x: textX, y: lineY, size: 8, font, color: GRAY }
      );

      y -= QR_BOX + 12;
    }

    if (isCod) {
      const contact = profile.whatsapp || profile.phone;
      if (contact) {
        y -= 2;
        wrapped(
          `After paying, send the screenshot to ${contact} on WhatsApp with bill no ${order.orderNumber}.`,
          480,
          { size: 8, color: GRAY }
        );
      }
    }
  }

  y -= 10;
  ensureSpace(30);
  page.drawText("Thank you for shopping with us!", {
    x: MARGIN,
    y,
    size: 9,
    font,
    color: GREEN,
  });

  return doc.save();
}
