import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getCollection } from "@/lib/db";
import { requireAdmin, isSameOriginRequest } from "@/lib/auth";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { productInputSchema } from "@/lib/validation";
import { slugifyProduct, uniqueProductSlug } from "@/lib/productSlug";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const GET = withErrorHandling("products.list", async (request: Request) => {
  const admin = await requireAdmin();
  if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");

  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  const categoryId = url.searchParams.get("categoryId") ?? "";
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") ?? 50) || 50));

  const query: Record<string, unknown> = {};
  if (q.length >= 2) {
    const pattern = new RegExp(escapeRegex(q), "i");
    query.$or = [{ name_en: pattern }, { name_ne: pattern }];
  }
  if (ObjectId.isValid(categoryId)) {
    query.categoryId = new ObjectId(categoryId);
  }

  const products = await getCollection("products");
  const [items, total] = await Promise.all([
    products
      .find(query)
      .sort({ sortOrder: 1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    products.countDocuments(query),
  ]);

  return NextResponse.json({ products: items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

export const POST = withErrorHandling("products.create", async (request: Request) => {
  const admin = await requireAdmin();
  if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
  if (!(await isSameOriginRequest())) {
    return jsonError(403, "Cross-origin request rejected", "CSRF");
  }

  const parsed = await parseJson(request, productInputSchema);
  if (!parsed.ok) return parsed.response;
  const input = parsed.data;

  const now = new Date();
  const products = await getCollection("products");

  // The slug is assigned once and never regenerated: a product URL that changes
  // when the name is edited would lose every ranking and backlink it earned.
  const base = slugifyProduct(input.name_en, input.unit);
  const slug = await uniqueProductSlug(base, async (candidate) =>
    Boolean(await products.findOne({ slug: candidate }, { projection: { _id: 1 } }))
  );

  const doc = {
    slug,
    name_en: input.name_en,
    name_ne: input.name_ne ?? "",
    description_en: input.description_en ?? "",
    description_ne: input.description_ne ?? "",
    categoryId: input.categoryId ? new ObjectId(input.categoryId) : null,
    price: Math.round(input.price),
    unit: input.unit,
    imageUrl: input.imageUrl ?? "",
    inStock: input.inStock ?? true,
    stockCount: input.stockCount ?? null,
    featured: input.featured ?? false,
    sortOrder: input.sortOrder ?? 0,
    active: input.active ?? true,
    createdAt: now,
    updatedAt: now,
  };

  const result = await products.insertOne(doc);
  return NextResponse.json({ ...doc, _id: result.insertedId }, { status: 201 });
});
