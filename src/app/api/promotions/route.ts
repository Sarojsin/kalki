import { NextResponse } from "next/server";
import { getCollection } from "@/lib/db";
import { requireAdmin, isSameOriginRequest } from "@/lib/auth";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { promotionInputSchema } from "@/lib/validation";

export const GET = withErrorHandling("promotions.list", async () => {
  const admin = await requireAdmin();
  if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");

  const promotions = await getCollection("promotions");
  const items = await promotions.find().sort({ sortOrder: 1, createdAt: -1 }).toArray();
  return NextResponse.json(items);
});

export const POST = withErrorHandling("promotions.create", async (request: Request) => {
  const admin = await requireAdmin();
  if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
  if (!(await isSameOriginRequest())) {
    return jsonError(403, "Cross-origin request rejected", "CSRF");
  }

  const parsed = await parseJson(request, promotionInputSchema);
  if (!parsed.ok) return parsed.response;
  const input = parsed.data;

  if (input.mediaType === "video" && !input.posterUrl) {
    return jsonError(400, "A poster image is required for video promotions", "POSTER_REQUIRED");
  }

  const now = new Date();
  const doc = {
    mediaType: input.mediaType,
    mediaUrl: input.mediaUrl,
    posterUrl: input.posterUrl ?? "",
    caption_en: input.caption_en ?? "",
    caption_ne: input.caption_ne ?? "",
    active: input.active ?? true,
    sortOrder: input.sortOrder ?? 0,
    createdAt: now,
    updatedAt: now,
  };

  const promotions = await getCollection("promotions");
  const result = await promotions.insertOne(doc);
  return NextResponse.json({ ...doc, _id: result.insertedId }, { status: 201 });
});
