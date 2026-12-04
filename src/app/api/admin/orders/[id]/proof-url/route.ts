import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getCollection } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { jsonError, withErrorHandling } from "@/lib/http";
import { signedProofUrl } from "@/lib/cloudinary";

export const dynamic = "force-dynamic";

/**
 * Returns a short-lived signed URL for an authenticated Cloudinary asset.
 * Payment proofs are never public, so the storefront cannot embed them.
 */
export const GET = withErrorHandling(
  "admin.orders.proofUrl",
  async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const admin = await requireAdmin();
    if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");

    const { id } = await params;
    if (!ObjectId.isValid(id)) return jsonError(404, "Order not found", "NOT_FOUND");

    const orders = await getCollection("orders");
    const order = await orders.findOne({ _id: new ObjectId(id) });
    if (!order) return jsonError(404, "Order not found", "NOT_FOUND");

    const publicId = order.paymentScreenshotPublicId;
    if (typeof publicId !== "string" || !publicId) {
      return jsonError(404, "No payment screenshot", "NO_PROOF");
    }

    return NextResponse.json({ url: signedProofUrl(publicId) });
  }
);
