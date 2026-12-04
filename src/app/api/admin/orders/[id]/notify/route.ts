import { NextResponse, after } from "next/server";
import { z } from "zod";
import { ObjectId } from "mongodb";
import { getCollection } from "@/lib/db";
import { requireAdmin, isSameOriginRequest } from "@/lib/auth";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { notifyOrder, type NotifiableOrder } from "@/lib/notifyOrder";

const bodySchema = z.object({
  event: z.enum([
    "created",
    "payment_submitted",
    "payment_verified",
    "payment_rejected",
  ]),
});

export const POST = withErrorHandling(
  "admin.orders.notify",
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

    const orders = await getCollection("orders");
    const order = await orders.findOne({ _id: new ObjectId(id) });
    if (!order) return jsonError(404, "Order not found", "NOT_FOUND");

    const notifiable = order as unknown as NotifiableOrder;

    after(async () => {
      await notifyOrder(notifiable, parsed.data.event, { force: true });
    });

    return NextResponse.json({ success: true, queued: true });
  }
);
