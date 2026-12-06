import {
  PDFDocument,
  StandardFonts,
  rgb,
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
  profile: StoreProfileInput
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
  textLine("Payment", { bold: true, size: 10 });
  textLine(
    order.paymentMethod === "cod"
      ? "Method: Cash on delivery"
      : `Method: QR online${order.paymentQrUsed?.label_en ? ` (${order.paymentQrUsed.label_en})` : ""}`
  );
  textLine(`Status: ${order.paymentStatus.replace(/_/g, " ")}`, { color: GRAY });
  if (order.transactionId) {
    textLine(`Transaction ID: ${order.transactionId}`, { color: GRAY });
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
