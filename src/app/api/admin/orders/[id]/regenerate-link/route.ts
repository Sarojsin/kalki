import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getCollection } from "@/lib/db";
import { requireAdmin, isSameOriginRequest } from "@/lib/auth";
import { jsonError, withErrorHandling } from "@/lib/http";
import { generateOrderToken } from "@/lib/orderToken";

export const POST = withErrorHandling(
  "admin.orders.regenerateLink",
  async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const admin = await requireAdmin();
    if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
    if (!(await isSameOriginRequest())) {
      return jsonError(403, "Cross-origin request rejected", "CSRF");
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) return jsonError(404, "Order not found", "NOT_FOUND");

    const orders = await getCollection("orders");
    const order = await orders.findOne({ _id: new ObjectId(id) });
    if (!order) return jsonError(404, "Order not found", "NOT_FOUND");

    const { token, hash } = generateOrderToken();
    await orders.updateOne(
      { _id: order._id },
      { $set: { accessTokenHash: hash, updatedAt: new Date() } }
    );

    const base = (process.env.APP_URL || "").replace(/\/$/, "");
    const path = order.paymentMethod === "qr" && order.paymentStatus !== "verified"
      ? `/pay/${id}?t=${token}`
      : `/order/${id}?t=${token}`;

    return NextResponse.json({
      token,
      url: `${base}${path}`,
      warning: "The previous link no longer works.",
    });
  }
);
