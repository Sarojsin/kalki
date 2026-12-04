import { NextResponse, after } from "next/server";
import { z } from "zod";
import { getCollection } from "@/lib/db";
import { findOrderByToken, tokenFromRequest } from "@/lib/orderAccess";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { notifyOrder, type NotifiableOrder } from "@/lib/notifyOrder";
import { logger } from "@/lib/logger";

const bodySchema = z
  .object({
    transactionId: z.string().trim().min(3).max(64).optional(),
    screenshotPublicId: z.string().trim().min(3).max(300).optional(),
    qrLabel: z.string().trim().max(60).optional(),
  })
  .refine((value) => value.transactionId || value.screenshotPublicId, {
    message: "Enter a transaction ID or upload a screenshot",
  });

export const POST = withErrorHandling(
  "orders.payment.submit",
  async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;

    const limit = await rateLimit(
      `payment:ip:${clientIp(request)}`,
      20,
      60 * 60_000
    );
    if (!limit.ok) {
      return jsonError(429, "Too many attempts. Please try again later.", "RATE_LIMITED");
    }

    const order = await findOrderByToken(id, tokenFromRequest(request));
    if (!order) return jsonError(404, "Order not found", "NOT_FOUND");

    if (order.paymentMethod !== "qr") {
      return jsonError(400, "This order does not require online payment.", "NOT_QR_ORDER");
    }

    if (order.paymentStatus === "verified") {
      return jsonError(409, "This payment has already been verified.", "ALREADY_VERIFIED");
    }
    if (order.paymentStatus === "submitted") {
      return jsonError(409, "Payment proof was already submitted.", "ALREADY_SUBMITTED");
    }
    if (order.status === "cancelled" || order.paymentStatus === "rejected") {
      return jsonError(409, "This order was cancelled. Please contact the store.", "ORDER_CANCELLED");
    }

    const parsed = await parseJson(request, bodySchema);
    if (!parsed.ok) return parsed.response;
    const input = parsed.data;

    const qrs = Array.isArray(order.paymentQrs)
      ? (order.paymentQrs as { label_en: string }[])
      : [];
    const matchedQr = input.qrLabel
      ? qrs.find((qr) => qr.label_en === input.qrLabel)
      : undefined;

    const now = new Date();
    const update: Record<string, unknown> = {
      paymentStatus: "submitted",
      transactionId: input.transactionId ?? order.transactionId ?? null,
      paymentSubmittedAt: now,
      updatedAt: now,
    };

    if (input.screenshotPublicId) {
      if (!input.screenshotPublicId.startsWith("kalki-store/proofs/")) {
        return jsonError(400, "Invalid screenshot reference", "INVALID_PROOF");
      }
      update.paymentScreenshotPublicId = input.screenshotPublicId;
    }

    if (matchedQr) {
      update.paymentQrUsed = { label_en: matchedQr.label_en };
    }

    const orders = await getCollection("orders");
    await orders.updateOne({ _id: order._id }, { $set: update });

    const updated = {
      ...order,
      ...update,
    } as unknown as NotifiableOrder;

    after(async () => {
      await notifyOrder(updated, "payment_submitted");
    });

    logger.info("order.payment_submitted", {
      orderId: String(order._id),
      orderNumber: order.orderNumber,
    });

    return NextResponse.json({ success: true, paymentStatus: "submitted" });
  }
);
