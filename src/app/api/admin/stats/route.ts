import { NextResponse } from "next/server";
import { getCollection } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { jsonError, withErrorHandling } from "@/lib/http";

export const GET = withErrorHandling("admin.stats", async () => {
  const admin = await requireAdmin();
  if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");

  const [orders, products] = await Promise.all([
    getCollection("orders"),
    getCollection("products"),
  ]);

  const [totalOrders, totalProducts, pendingOrders, awaitingPayment, notifyAlerts, recentOrders] =
    await Promise.all([
      orders.countDocuments(),
      products.countDocuments(),
      orders.countDocuments({ status: "new" }),
      orders.countDocuments({ paymentStatus: "submitted" }),
      orders.countDocuments({ notifyAlert: true }),
      orders.find().sort({ createdAt: -1 }).limit(8).toArray(),
    ]);

  return NextResponse.json({
    totalOrders,
    totalProducts,
    pendingOrders,
    awaitingPayment,
    notifyAlerts,
    recentOrders,
  });
});
