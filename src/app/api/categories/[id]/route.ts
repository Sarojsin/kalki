import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getCollection } from "@/lib/db";
import { requireAdmin, isSameOriginRequest } from "@/lib/auth";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { categoryInputSchema } from "@/lib/validation";

export const PUT = withErrorHandling(
  "categories.update",
  async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const admin = await requireAdmin();
    if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
    if (!(await isSameOriginRequest())) {
      return jsonError(403, "Cross-origin request rejected", "CSRF");
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) return jsonError(404, "Category not found", "NOT_FOUND");

    const parsed = await parseJson(request, categoryInputSchema.partial());
    if (!parsed.ok) return parsed.response;
    const input = parsed.data;

    const categories = await getCollection("categories");

    if (input.slug) {
      const duplicate = await categories.findOne({
        slug: input.slug,
        _id: { $ne: new ObjectId(id) },
      });
      if (duplicate) {
        return jsonError(409, "A category with this slug already exists", "DUPLICATE_SLUG");
      }
    }

    const update: Record<string, unknown> = { updatedAt: new Date() };
    for (const key of [
      "name_en",
      "name_ne",
      "slug",
      "imageUrl",
      "sortOrder",
      "active",
    ] as const) {
      if (input[key] !== undefined) update[key] = input[key];
    }

    const result = await categories.updateOne(
      { _id: new ObjectId(id) },
      { $set: update }
    );

    if (result.matchedCount === 0) {
      return jsonError(404, "Category not found", "NOT_FOUND");
    }

    return NextResponse.json({ success: true });
  }
);

export const DELETE = withErrorHandling(
  "categories.delete",
  async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const admin = await requireAdmin();
    if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
    if (!(await isSameOriginRequest())) {
      return jsonError(403, "Cross-origin request rejected", "CSRF");
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) return jsonError(404, "Category not found", "NOT_FOUND");

    const products = await getCollection("products");
    const inUse = await products.countDocuments({ categoryId: new ObjectId(id) });
    if (inUse > 0) {
      return jsonError(
        409,
        `Move or delete the ${inUse} product(s) in this category first.`,
        "CATEGORY_IN_USE"
      );
    }

    const categories = await getCollection("categories");
    const result = await categories.deleteOne({ _id: new ObjectId(id) });
    if (result.deletedCount === 0) {
      return jsonError(404, "Category not found", "NOT_FOUND");
    }

    return NextResponse.json({ success: true });
  }
);
