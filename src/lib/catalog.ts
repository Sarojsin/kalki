import { ObjectId } from "mongodb";
import { getCollection } from "./db";
import { logger } from "./logger";
import type { StorefrontSale } from "./sale";
import type { ProductCardData } from "@/components/product/ProductCard";

export type { StorefrontSale };

export interface StorefrontProduct extends ProductCardData {
  slug: string;
  description_en: string;
  description_ne: string;
  categoryId: string | null;
  featured: boolean;
}

export interface StorefrontCategory {
  _id: string;
  name_en: string;
  name_ne: string;
  slug: string;
  imageUrl: string;
}

export interface StorefrontPromotion {
  _id: string;
  mediaType: "video" | "image";
  mediaUrl: string;
  posterUrl: string;
  caption_en: string;
  caption_ne: string;
}

/**
 * Storefront reads never throw. A database hiccup renders an empty section
 * instead of a 500 page, which is far better for a customer mid-checkout.
 */
async function safe<T>(name: string, fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    logger.error("catalog.read_failed", {
      name,
      error: error instanceof Error ? error.message : String(error),
    });
    return fallback;
  }
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toProduct(doc: Record<string, unknown>): StorefrontProduct {
  return {
    _id: String(doc._id),
    // Until a product has been backfilled, the id is still a working URL - the
    // route resolves both, so links never break mid-migration.
    slug: String(doc.slug || doc._id),
    name_en: String(doc.name_en ?? ""),
    name_ne: String(doc.name_ne ?? ""),
    unit: String(doc.unit ?? ""),
    price: Number(doc.price ?? 0),
    imageUrl: String(doc.imageUrl ?? ""),
    inStock: Boolean(doc.inStock),
    description_en: String(doc.description_en ?? ""),
    description_ne: String(doc.description_ne ?? ""),
    categoryId: doc.categoryId ? String(doc.categoryId) : null,
    featured: Boolean(doc.featured),
  };
}

export function getFeaturedProducts(limit = 8) {
  return safe(
    "featuredProducts",
    async () => {
      const products = await getCollection("products");
      const docs = await products
        .find({ active: true, featured: true })
        .sort({ sortOrder: 1, createdAt: -1 })
        .limit(limit)
        .toArray();
      return docs.map(toProduct);
    },
    [] as StorefrontProduct[]
  );
}

export function getLatestProducts(limit = 12) {
  return safe(
    "latestProducts",
    async () => {
      const products = await getCollection("products");
      const docs = await products
        .find({ active: true })
        .sort({ sortOrder: 1, createdAt: -1 })
        .limit(limit)
        .toArray();
      return docs.map(toProduct);
    },
    [] as StorefrontProduct[]
  );
}

export function getActiveCategories() {  return safe(
    "categories",
    async () => {
      const categories = await getCollection("categories");
      const docs = await categories
        .find({ active: true })
        .sort({ sortOrder: 1, name_en: 1 })
        .toArray();
      return docs.map((doc) => ({
        _id: String(doc._id),
        name_en: String(doc.name_en ?? ""),
        name_ne: String(doc.name_ne ?? ""),
        slug: String(doc.slug ?? ""),
        imageUrl: String(doc.imageUrl ?? ""),
      })) satisfies StorefrontCategory[];
    },
    [] as StorefrontCategory[]
  );
}

function toSale(doc: Record<string, unknown>): StorefrontSale {
  const endsAt =
    doc.saleEndsAt instanceof Date
      ? doc.saleEndsAt
      : new Date(String(doc.saleEndsAt ?? ""));
  return {
    _id: String(doc._id),
    name_en: String(doc.name_en ?? ""),
    name_ne: String(doc.name_ne ?? ""),
    unit: String(doc.unit ?? ""),
    imageUrl: String(doc.imageUrl ?? ""),
    originalPrice: Number(doc.originalPrice ?? 0),
    salePrice: Number(doc.salePrice ?? 0),
    saleEndsAt: Number.isFinite(endsAt.getTime())
      ? endsAt.toISOString()
      : new Date(0).toISOString(),
    inStock: doc.inStock !== false,
  };
}

/**
 * Live sale products for the home-page section. Expired or hidden sales are
 * filtered here so a stale tab can never show them, and an expired sale drops
 * out on the next render without anyone touching it.
 */
export function getActiveSaleProducts(limit = 20) {
  return safe(
    "saleProducts",
    async () => {
      const sales = await getCollection("sales");
      const docs = await sales
        .find({ active: true, saleEndsAt: { $gt: new Date() } })
        .sort({ sortOrder: 1, saleEndsAt: 1 })
        .limit(limit)
        .toArray();
      return docs.map((doc) => toSale(doc as Record<string, unknown>));
    },
    [] as StorefrontSale[]
  );
}

export function getActivePromotions() {
  return safe(
    "promotions",
    async () => {
      const promotions = await getCollection("promotions");
      const docs = await promotions
        .find({ active: true })
        .sort({ sortOrder: 1, createdAt: -1 })
        .limit(6)
        .toArray();
      return docs.map((doc) => ({
        _id: String(doc._id),
        mediaType: doc.mediaType === "video" ? "video" : "image",
        mediaUrl: String(doc.mediaUrl ?? ""),
        posterUrl: String(doc.posterUrl ?? ""),
        caption_en: String(doc.caption_en ?? ""),
        caption_ne: String(doc.caption_ne ?? ""),
      })) satisfies StorefrontPromotion[];
    },
    [] as StorefrontPromotion[]
  );
}

export function getProductById(id: string) {
  return safe(
    "product",
    async () => {
      if (!ObjectId.isValid(id)) return null;
      const products = await getCollection("products");
      const doc = await products.findOne({
        _id: new ObjectId(id),
        active: true,
      });
      return doc ? toProduct(doc) : null;
    },
    null as StorefrontProduct | null
  );
}

/**
 * Resolves a product URL segment that may be a clean slug or a legacy ObjectId.
 *
 * Old links (already shared with customers, printed on bills) must keep working
 * forever, so the id form is never removed - the canonical tag just points at
 * the slug form so search engines consolidate on one URL.
 *
 * Duplicate listings that were merged keep their old slug/id in `aliases`,
 * `previousSlug` or `mergedInto`, so a retired URL resolves to the product that
 * absorbed it instead of a 404.
 */
export function getProductBySlugOrId(value: string) {
  return safe(
    "productBySlugOrId",
    async () => {
      const products = await getCollection("products");
      let doc = await products.findOne(
        ObjectId.isValid(value)
          ? { _id: new ObjectId(value), active: true }
          : { slug: value, active: true }
      );
      if (!doc) {
        const legacy = ObjectId.isValid(value)
          ? await products.findOne({ _id: new ObjectId(value) })
          : await products.findOne({
              $or: [{ aliases: value }, { previousSlug: value }],
            });
        if (legacy?.mergedInto) {
          doc = await products.findOne({ _id: legacy.mergedInto, active: true });
        } else if (legacy?.active) {
          // A renamed product keeps its old slug in `aliases`.
          doc = legacy;
        }
      }
      return doc ? toProduct(doc) : null;
    },
    null as StorefrontProduct | null
  );
}

export function getCategoryBySlug(slug: string) {
  return safe(
    "category",
    async () => {
      const categories = await getCollection("categories");
      const doc = await categories.findOne({ slug, active: true });
      if (!doc) return null;
      return {
        _id: String(doc._id),
        name_en: String(doc.name_en ?? ""),
        name_ne: String(doc.name_ne ?? ""),
        slug: String(doc.slug ?? ""),
        imageUrl: String(doc.imageUrl ?? ""),
      } satisfies StorefrontCategory;
    },
    null as StorefrontCategory | null
  );
}

/** Category for a product page breadcrumb; null when it was deleted. */
export function getCategoryById(id: string | null) {
  return safe(
    "categoryById",
    async () => {
      if (!id || !ObjectId.isValid(id)) return null;
      const categories = await getCollection("categories");
      const doc = await categories.findOne({ _id: new ObjectId(id) });
      if (!doc) return null;
      return {
        _id: String(doc._id),
        name_en: String(doc.name_en ?? ""),
        name_ne: String(doc.name_ne ?? ""),
        slug: String(doc.slug ?? ""),
        imageUrl: String(doc.imageUrl ?? ""),
      } satisfies StorefrontCategory;
    },
    null as StorefrontCategory | null
  );
}

export function getProductsByCategory(categoryId: string) {
  return safe(
    "productsByCategory",
    async () => {
      if (!ObjectId.isValid(categoryId)) return [];
      const products = await getCollection("products");
      const docs = await products
        .find({ active: true, categoryId: new ObjectId(categoryId) })
        .sort({ sortOrder: 1, createdAt: -1 })
        .toArray();
      return docs.map(toProduct);
    },
    [] as StorefrontProduct[]
  );
}

/**
 * One window of a category's products plus the total count, used by the
 * home-page rails. In-stock items come first; the rest stay visible after them.
 */
export function getProductsByCategoryPage(
  categoryId: string,
  { skip = 0, limit = 10 }: { skip?: number; limit?: number } = {}
) {
  return safe(
    "productsByCategoryPage",
    async () => {
      if (!ObjectId.isValid(categoryId)) {
        return { products: [] as StorefrontProduct[], total: 0 };
      }
      const products = await getCollection("products");
      const query = { active: true, categoryId: new ObjectId(categoryId) };
      const [docs, total] = await Promise.all([
        products
          .find(query)
          .sort({ inStock: -1, sortOrder: 1, createdAt: -1, _id: 1 })
          .skip(Math.max(0, skip))
          .limit(Math.min(50, Math.max(1, limit)))
          .toArray(),
        products.countDocuments(query),
      ]);
      return { products: docs.map(toProduct), total };
    },
    { products: [] as StorefrontProduct[], total: 0 }
  );
}

export function searchProducts(query: string) {
  return safe(
    "searchProducts",
    async () => {
      const term = query.trim();
      if (term.length < 2) return [];
      const pattern = new RegExp(escapeRegex(term), "i");
      const products = await getCollection("products");
      const docs = await products
        .find({
          active: true,
          $or: [
            { name_en: pattern },
            { name_ne: pattern },
            { description_en: pattern },
          ],
        })
        .sort({ inStock: -1, sortOrder: 1 })
        .limit(60)
        .toArray();
      return docs.map(toProduct);
    },
    [] as StorefrontProduct[]
  );
}
