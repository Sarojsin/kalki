import { NextResponse, after } from "next/server";
import { z } from "zod";
import { ObjectId } from "mongodb";
import { getCollection } from "@/lib/db";
import { requireAdmin, isSameOriginRequest } from "@/lib/auth";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { notifyOrder, type NotifiableOrder } from "@/lib/notifyOrder";
import { logger } from "@/lib/logger";

const bodySchema = z.object({
  action: z.enum(["verify", "reject"]),
  note: z.string().trim().max(300).optional(),
});

export const POST = withErrorHandling(
  "orders.payment.action",
  async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const admin = await requireAdmin();
    if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
    if (!(await isSameOriginRequest())) {
      return jsonError(403, "Cross-origin request rejected", "CSRF");
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) return jsonError(404, "Order not found", "NOT_FOUND");

    const parsed = await parseJson(request, bodySchema);
    if (!parsed.ok) return parsed.response;
    const { action, note } = parsed.data;

    const orders = await getCollection("orders");
    const order = await orders.findOne({ _id: new ObjectId(id) });
    if (!order) return jsonError(404, "Order not found", "NOT_FOUND");

    if (order.paymentMethod !== "qr") {
      return jsonError(400, "This order has no online payment to review.", "NOT_QR_ORDER");
    }

    // Idempotent: a double click must not re-notify or corrupt state.
    if (
      (action === "verify" && order.paymentStatus === "verified") ||
      (action === "reject" && order.paymentStatus === "rejected")
    ) {
      return NextResponse.json({ success: true, alreadyProcessed: true });
    }

    if (order.paymentStatus !== "submitted") {
      return jsonError(
        409,
        "There is no submitted payment to review.",
        "NOT_SUBMITTED"
      );
    }

    const now = new Date();
    const nextStatus = action === "verify" ? "confirmed" : "cancelled";
    const paymentStatus = action === "verify" ? "verified" : "rejected";

    const update = {
      paymentStatus,
      status: nextStatus,
      paymentReviewedAt: now,
      paymentReviewNote: note ?? null,
      updatedAt: now,
    };

    await orders.updateOne(
      { _id: order._id },
      {
        $set: update,
        $push: {
          statusHistory: {
            status: nextStatus,
            at: now,
            by: admin.email,
            note: action === "verify" ? "payment verified" : "payment rejected",
          },
        } as never,
      }
    );

    const updated = { ...order, ...update } as unknown as NotifiableOrder;

    after(async () => {
      await notifyOrder(
        updated,
        action === "verify" ? "payment_verified" : "payment_rejected"
      );
    });

    logger.info("order.payment_reviewed", {
      orderId: id,
      orderNumber: order.orderNumber,
      action,
      by: admin.email,
    });

    return NextResponse.json({ success: true, paymentStatus, status: nextStatus });
  }
);
