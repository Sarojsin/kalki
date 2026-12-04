import { NextResponse } from "next/server";
import { getCollection } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { jsonError, withErrorHandling } from "@/lib/http";
import { ORDER_STATUSES } from "@/lib/orders";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const GET = withErrorHandling("admin.orders.list", async (request: Request) => {
  const admin = await requireAdmin();
  if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");

  const url = new URL(request.url);
  const status = url.searchParams.get("status") ?? "";
  const payment = url.searchParams.get("payment") ?? "";
  const q = (url.searchParams.get("q") ?? "").trim();
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") ?? 20) || 20));

  const query: Record<string, unknown> = {};

  if (ORDER_STATUSES.includes(status as never)) {
    query.status = status;
  }
  if (payment === "submitted" || payment === "verified" || payment === "pending") {
    query.paymentStatus = payment;
  }
  if (q.length >= 2) {
    const pattern = new RegExp(escapeRegex(q), "i");
    query.$or = [
      { orderNumber: pattern },
      { "customer.name": pattern },
      { "customer.phone": pattern },
    ];
  }

  const orders = await getCollection("orders");
  const [items, total] = await Promise.all([
    orders
      .find(query, {
        projection: { accessTokenHash: 0, idempotencyKey: 0 },
      })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    orders.countDocuments(query),
  ]);

  return NextResponse.json({
    orders: items,
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  });
});
