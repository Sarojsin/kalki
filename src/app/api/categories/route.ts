import { NextResponse } from "next/server";
import { getCollection } from "@/lib/db";
import { requireAdmin, isSameOriginRequest } from "@/lib/auth";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { categoryInputSchema } from "@/lib/validation";

export const GET = withErrorHandling("categories.list", async () => {
  const admin = await requireAdmin();
  if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");

  const categories = await getCollection("categories");
  const items = await categories.find().sort({ sortOrder: 1, name_en: 1 }).toArray();
  return NextResponse.json(items);
});

export const POST = withErrorHandling("categories.create", async (request: Request) => {
  const admin = await requireAdmin();
  if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
  if (!(await isSameOriginRequest())) {
    return jsonError(403, "Cross-origin request rejected", "CSRF");
  }

  const parsed = await parseJson(request, categoryInputSchema);
  if (!parsed.ok) return parsed.response;
  const input = parsed.data;

  const categories = await getCollection("categories");
  const existing = await categories.findOne({ slug: input.slug });
  if (existing) {
    return jsonError(409, "A category with this slug already exists", "DUPLICATE_SLUG");
  }

  const now = new Date();
  const doc = {
    name_en: input.name_en,
    name_ne: input.name_ne ?? "",
    slug: input.slug,
    imageUrl: input.imageUrl ?? "",
    sortOrder: input.sortOrder ?? 0,
    active: input.active ?? true,
    createdAt: now,
    updatedAt: now,
  };

  const result = await categories.insertOne(doc);
  return NextResponse.json({ ...doc, _id: result.insertedId }, { status: 201 });
});
