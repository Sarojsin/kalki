import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getCollection } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import {
  findOrderByToken,
  tokenFromRequest,
  type OrderRecord,
} from "@/lib/orderAccess";
import { jsonError, withErrorHandling } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { logger } from "@/lib/logger";
import { buildInvoicePdf } from "@/lib/invoicePdf";
import type { MessageOrder } from "@/lib/orderMessage";
import {
  DEFAULT_PAYMENT_SETTINGS,
  DEFAULT_STORE_PROFILE,
  getPaymentSettings,
  getStoreProfile,
} from "@/lib/settings";

/**
 * Rebuilt on every request from the current settings, so reprinting an old bill
 * always carries the QR the admin has published now. Reachable with the order
 * token (customer) or an admin session (dashboard).
 */
export const dynamic = "force-dynamic";

export const GET = withErrorHandling(
  "orders.invoice",
  async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;

    const limit = await rateLimit(`invoice:ip:${clientIp(request)}`, 30, 60_000);
    if (!limit.ok) {
      return jsonError(429, "Too many requests. Please try again later.", "RATE_LIMITED");
    }

    let order = await findOrderByToken(id, tokenFromRequest(request));
    let printedBy = "customer";

    if (!order) {
      const admin = await requireAdmin();
      if (!admin) return jsonError(404, "Order not found", "NOT_FOUND");
      if (!ObjectId.isValid(id)) {
        return jsonError(404, "Order not found", "NOT_FOUND");
      }
      const orders = await getCollection("orders");
      const doc = await orders.findOne({ _id: new ObjectId(id) });
      if (!doc) return jsonError(404, "Order not found", "NOT_FOUND");
      order = doc as unknown as OrderRecord;
      printedBy = admin.email;
    }

    const [profile, payment] = await Promise.all([
      getStoreProfile().catch(() => DEFAULT_STORE_PROFILE),
      getPaymentSettings().catch(() => DEFAULT_PAYMENT_SETTINGS),
    ]);

    const pdf = await buildInvoicePdf(
      { ...order, _id: String(order._id) } as unknown as MessageOrder,
      profile,
      {
        qrs: payment.paymentQrs
          .filter((qr) => qr.active !== false && qr.imageUrl.trim() !== "")
          .map((qr) => ({
            label: qr.label_en,
            imageUrl: qr.imageUrl,
            accountDetails: qr.accountDetails,
          })),
      }
    );

    const filename = `invoice-${order.orderNumber.replace(
      /[^A-Za-z0-9._-]/g,
      ""
    )}.pdf`;
    const download =
      new URL(request.url).searchParams.get("download") === "1";

    logger.info("order.invoice", {
      orderId: String(order._id),
      orderNumber: order.orderNumber,
      by: printedBy,
    });

    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${
          download ? "attachment" : "inline"
        }; filename="${filename}"`,
        "Cache-Control": "private, no-store, max-age=0",
      },
    });
  }
);
