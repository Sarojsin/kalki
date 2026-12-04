import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getCollection } from "@/lib/db";
import { requireAdmin, isSameOriginRequest } from "@/lib/auth";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { promotionInputSchema } from "@/lib/validation";

export const PUT = withErrorHandling(
  "promotions.update",
  async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const admin = await requireAdmin();
    if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
    if (!(await isSameOriginRequest())) {
      return jsonError(403, "Cross-origin request rejected", "CSRF");
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) return jsonError(404, "Promotion not found", "NOT_FOUND");

    const parsed = await parseJson(request, promotionInputSchema.partial());
    if (!parsed.ok) return parsed.response;
    const input = parsed.data;

    const update: Record<string, unknown> = { updatedAt: new Date() };
    for (const key of [
      "mediaType",
      "mediaUrl",
      "posterUrl",
      "caption_en",
      "caption_ne",
      "active",
      "sortOrder",
    ] as const) {
      if (input[key] !== undefined) update[key] = input[key];
    }

    const promotions = await getCollection("promotions");
    const result = await promotions.updateOne(
      { _id: new ObjectId(id) },
      { $set: update }
    );

    if (result.matchedCount === 0) {
      return jsonError(404, "Promotion not found", "NOT_FOUND");
    }

    return NextResponse.json({ success: true });
  }
);

export const DELETE = withErrorHandling(
  "promotions.delete",
  async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const admin = await requireAdmin();
    if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
    if (!(await isSameOriginRequest())) {
      return jsonError(403, "Cross-origin request rejected", "CSRF");
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) return jsonError(404, "Promotion not found", "NOT_FOUND");

    const promotions = await getCollection("promotions");
    const result = await promotions.deleteOne({ _id: new ObjectId(id) });
    if (result.deletedCount === 0) {
      return jsonError(404, "Promotion not found", "NOT_FOUND");
    }

    return NextResponse.json({ success: true });
  }
);
