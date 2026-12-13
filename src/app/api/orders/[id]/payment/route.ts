import { NextResponse, after } from "next/server";
import { z } from "zod";
import { getCollection } from "@/lib/db";
import { findOrderByToken, tokenFromRequest } from "@/lib/orderAccess";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { notifyOrder, type NotifiableOrder } from "@/lib/notifyOrder";
import { paymentSubmissionBlock } from "@/lib/paymentRules";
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

    // Method alone is not the gate: a cash-on-delivery order may be paid online
    // before it is delivered, so the current payment state decides.
    const blocked = paymentSubmissionBlock(order);
    if (!blocked.ok) {
      // Unreachable states stay a 400 to keep the previous contract; every
      // real conflict (already paid, delivered, cancelled) is a 409.
      const status = blocked.absence === "NOT_PAYABLE" ? 400 : 409;
      return jsonError(status, blocked.reason, blocked.absence);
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
