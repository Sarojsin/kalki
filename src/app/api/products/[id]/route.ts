import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getCollection } from "@/lib/db";
import { requireAdmin, isSameOriginRequest } from "@/lib/auth";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { productInputSchema } from "@/lib/validation";

export const PUT = withErrorHandling(
  "products.update",
  async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const admin = await requireAdmin();
    if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
    if (!(await isSameOriginRequest())) {
      return jsonError(403, "Cross-origin request rejected", "CSRF");
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) return jsonError(404, "Product not found", "NOT_FOUND");

    const parsed = await parseJson(request, productInputSchema.partial());
    if (!parsed.ok) return parsed.response;
    const input = parsed.data;

    const update: Record<string, unknown> = { updatedAt: new Date() };
    for (const key of [
      "name_en",
      "name_ne",
      "description_en",
      "description_ne",
      "unit",
      "imageUrl",
      "inStock",
      "stockCount",
      "featured",
      "sortOrder",
      "active",
    ] as const) {
      if (input[key] !== undefined) update[key] = input[key];
    }
    if (input.price !== undefined) update.price = Math.round(input.price);
    if (input.categoryId !== undefined) {
      update.categoryId = input.categoryId ? new ObjectId(input.categoryId) : null;
    }

    const products = await getCollection("products");
    const result = await products.updateOne(
      { _id: new ObjectId(id) },
      { $set: update }
    );

    if (result.matchedCount === 0) {
      return jsonError(404, "Product not found", "NOT_FOUND");
    }

    return NextResponse.json({ success: true });
  }
);

export const DELETE = withErrorHandling(
  "products.delete",
  async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const admin = await requireAdmin();
    if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
    if (!(await isSameOriginRequest())) {
      return jsonError(403, "Cross-origin request rejected", "CSRF");
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) return jsonError(404, "Product not found", "NOT_FOUND");

    const products = await getCollection("products");
    const result = await products.deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      return jsonError(404, "Product not found", "NOT_FOUND");
    }

    return NextResponse.json({ success: true });
  }
);
