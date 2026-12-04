import { NextResponse } from "next/server";
import { z } from "zod";
import { getCollection } from "@/lib/db";
import { findOrderByToken, tokenFromRequest } from "@/lib/orderAccess";
import { decodeImageDataUrl, getCloudinary } from "@/lib/cloudinary";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/rateLimit";

// Vercel rejects request bodies over ~4.5 MB; base64 inflates by ~33%, so the
// decoded image must stay well under 3 MB.
const MAX_PROOF_BYTES = 3 * 1024 * 1024;

const bodySchema = z.object({
  file: z.string().min(32).max(8 * 1024 * 1024),
});

export const POST = withErrorHandling(
  "orders.proof.upload",
  async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;

    const limit = await rateLimit(`proof:ip:${clientIp(request)}`, 20, 60 * 60_000);
    if (!limit.ok) {
      return jsonError(429, "Too many uploads. Please try again later.", "RATE_LIMITED");
    }

    const order = await findOrderByToken(id, tokenFromRequest(request));
    if (!order) return jsonError(404, "Order not found", "NOT_FOUND");

    const parsed = await parseJson(request, bodySchema);
    if (!parsed.ok) return parsed.response;

    const decoded = decodeImageDataUrl(parsed.data.file, MAX_PROOF_BYTES);
    if ("error" in decoded) return jsonError(400, decoded.error, "INVALID_IMAGE");

    const dataUrl = `data:${decoded.mime};base64,${decoded.buffer.toString("base64")}`;

    const result = await getCloudinary().uploader.upload(dataUrl, {
      folder: "kalki-store/proofs",
      type: "authenticated",
      resource_type: "image",
      overwrite: false,
    });

    const orders = await getCollection("orders");
    await orders.updateOne(
      { _id: order._id },
      {
        $set: {
          paymentScreenshotPublicId: result.public_id,
          updatedAt: new Date(),
        },
      }
    );

    return NextResponse.json({ publicId: result.public_id });
  }
);
