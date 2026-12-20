import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getCollection } from "@/lib/db";
import { requireAdmin, isSameOriginRequest } from "@/lib/auth";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { saleUpdateSchema } from "@/lib/validation";

export const PUT = withErrorHandling(
  "sales.update",
  async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const admin = await requireAdmin();
    if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
    if (!(await isSameOriginRequest())) {
      return jsonError(403, "Cross-origin request rejected", "CSRF");
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return jsonError(404, "Sale product not found", "NOT_FOUND");
    }

    const parsed = await parseJson(request, saleUpdateSchema);
    if (!parsed.ok) return parsed.response;
    const input = parsed.data;

    const sales = await getCollection("sales");
    const existing = await sales.findOne({ _id: new ObjectId(id) });
    if (!existing) {
      return jsonError(404, "Sale product not found", "NOT_FOUND");
    }

    const originalPrice =
      input.originalPrice !== undefined
        ? Math.round(input.originalPrice)
        : Number(existing.originalPrice);
    const salePrice =
      input.salePrice !== undefined
        ? Math.round(input.salePrice)
        : Number(existing.salePrice);
    if (salePrice >= originalPrice) {
      return jsonError(
        400,
        "Sale price must be lower than the original price",
        "VALIDATION_ERROR"
      );
    }

    const update: Record<string, unknown> = { updatedAt: new Date() };
    for (const key of [
      "name_en",
      "name_ne",
      "unit",
      "imageUrl",
      "inStock",
      "active",
      "sortOrder",
    ] as const) {
      if (input[key] !== undefined) update[key] = input[key];
    }
    if (input.originalPrice !== undefined) update.originalPrice = originalPrice;
    if (input.salePrice !== undefined) update.salePrice = salePrice;
    if (input.saleEndsAt !== undefined) {
      const endsAt = Date.parse(input.saleEndsAt);
      if (!Number.isFinite(endsAt) || endsAt <= Date.now()) {
        return jsonError(
          400,
          "The sale must end in the future",
          "VALIDATION_ERROR"
        );
      }
      update.saleEndsAt = new Date(endsAt);
    }

    const result = await sales.updateOne(
      { _id: new ObjectId(id) },
      { $set: update }
    );
    if (result.matchedCount === 0) {
      return jsonError(404, "Sale product not found", "NOT_FOUND");
    }

    return NextResponse.json({ success: true });
  }
);

export const DELETE = withErrorHandling(
  "sales.delete",
  async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const admin = await requireAdmin();
    if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
    if (!(await isSameOriginRequest())) {
      return jsonError(403, "Cross-origin request rejected", "CSRF");
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return jsonError(404, "Sale product not found", "NOT_FOUND");
    }

    const sales = await getCollection("sales");
    const result = await sales.deleteOne({ _id: new ObjectId(id) });
    if (result.deletedCount === 0) {
      return jsonError(404, "Sale product not found", "NOT_FOUND");
    }

    return NextResponse.json({ success: true });
  }
);
