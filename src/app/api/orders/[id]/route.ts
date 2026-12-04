import { NextResponse } from "next/server";
import { z } from "zod";
import { ObjectId } from "mongodb";
import { getCollection } from "@/lib/db";
import { requireAdmin, isSameOriginRequest } from "@/lib/auth";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { canTransition, ORDER_STATUSES, type OrderStatus } from "@/lib/orders";
import { logger } from "@/lib/logger";

const bodySchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(300).optional(),
});

export const GET = withErrorHandling(
  "orders.admin.get",
  async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const admin = await requireAdmin();
    if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");

    const { id } = await params;
    if (!ObjectId.isValid(id)) return jsonError(404, "Order not found", "NOT_FOUND");

    const orders = await getCollection("orders");
    const order = await orders.findOne({ _id: new ObjectId(id) });
    if (!order) return jsonError(404, "Order not found", "NOT_FOUND");

    const { accessTokenHash, ...safe } = order;
    return NextResponse.json(safe);
  }
);

export const PUT = withErrorHandling(
  "orders.admin.update",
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
    const { status, note } = parsed.data;

    const orders = await getCollection("orders");
    const order = await orders.findOne({ _id: new ObjectId(id) });
    if (!order) return jsonError(404, "Order not found", "NOT_FOUND");

    if (order.status === status) {
      return NextResponse.json({ success: true, alreadyProcessed: true });
    }

    if (!canTransition(order.status as OrderStatus, status)) {
      return jsonError(
        409,
        `Cannot move an order from "${order.status}" to "${status}".`,
        "INVALID_TRANSITION"
      );
    }

    // A QR order must be paid before it can be confirmed.
    if (status === "confirmed" && order.paymentMethod === "qr" && order.paymentStatus !== "verified") {
      return jsonError(
        409,
        "Verify the payment before confirming this order.",
        "PAYMENT_NOT_VERIFIED"
      );
    }

    const now = new Date();
    await orders.updateOne(
      { _id: order._id },
      {
        $set: { status, updatedAt: now },
        $push: {
          statusHistory: {
            status,
            at: now,
            by: admin.email,
            note: note ?? null,
          },
        } as never,
      }
    );

    logger.info("order.status_changed", {
      orderId: id,
      orderNumber: order.orderNumber,
      from: order.status,
      to: status,
      by: admin.email,
    });

    return NextResponse.json({ success: true, status });
  }
);
