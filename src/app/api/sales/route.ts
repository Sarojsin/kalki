import { NextResponse } from "next/server";
import { getCollection } from "@/lib/db";
import { requireAdmin, isSameOriginRequest } from "@/lib/auth";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { saleInputSchema } from "@/lib/validation";

export const GET = withErrorHandling("sales.list", async () => {
  const admin = await requireAdmin();
  if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");

  const sales = await getCollection("sales");
  const items = await sales
    .find()
    .sort({ sortOrder: 1, saleEndsAt: 1, createdAt: -1 })
    .toArray();
  return NextResponse.json(items);
});

export const POST = withErrorHandling("sales.create", async (request: Request) => {
  const admin = await requireAdmin();
  if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
  if (!(await isSameOriginRequest())) {
    return jsonError(403, "Cross-origin request rejected", "CSRF");
  }

  const parsed = await parseJson(request, saleInputSchema);
  if (!parsed.ok) return parsed.response;
  const input = parsed.data;

  const now = new Date();
  const doc = {
    name_en: input.name_en,
    name_ne: input.name_ne ?? "",
    unit: input.unit,
    imageUrl: input.imageUrl ?? "",
    originalPrice: Math.round(input.originalPrice),
    salePrice: Math.round(input.salePrice),
    saleEndsAt: new Date(input.saleEndsAt),
    inStock: input.inStock ?? true,
    active: input.active ?? true,
    sortOrder: input.sortOrder ?? 0,
    createdAt: now,
    updatedAt: now,
  };

  const sales = await getCollection("sales");
  const result = await sales.insertOne(doc);
  return NextResponse.json({ ...doc, _id: result.insertedId }, { status: 201 });
});
