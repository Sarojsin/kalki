"use server";

import { getProductsByCategoryPage } from "@/lib/catalog";
import type { ProductCardData } from "@/components/product/ProductCard";

/**
 * Next window of a category's products for a home-page shelf. Only public
 * storefront fields are returned - never cost, stock counts or admin data.
 */
export async function loadMoreCategoryProducts(
  categoryId: string,
  skip: number,
  limit = 5
): Promise<{ products: ProductCardData[]; total: number }> {
  if (
    typeof categoryId !== "string" ||
    typeof skip !== "number" ||
    !Number.isFinite(skip)
  ) {
    return { products: [], total: 0 };
  }

  const safeLimit = Number.isFinite(limit)
    ? Math.min(20, Math.max(1, Math.floor(limit)))
    : 5;

  const { products, total } = await getProductsByCategoryPage(categoryId, {
    skip: Math.max(0, Math.min(10_000, Math.floor(skip))),
    limit: safeLimit,
  });

  const publicProducts: ProductCardData[] = products.map((product) => ({
    _id: product._id,
    // The card links through the slug; without it, opening a card loaded by
    // "Show more" would fall back to the raw id URL.
    slug: product.slug,
    name_en: product.name_en,
    name_ne: product.name_ne,
    unit: product.unit,
    price: product.price,
    imageUrl: product.imageUrl,
    inStock: product.inStock,
  }));

  return { products: publicProducts, total };
}
