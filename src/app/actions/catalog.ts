"use server";

import { getProductsByCategoryPage } from "@/lib/catalog";
import type { ProductCardData } from "@/components/product/ProductCard";

/**
 * Next window of a category's products for the home-page rails. Only public
 * storefront fields are returned - never cost, stock counts or admin data.
 */
export async function loadMoreCategoryProducts(
  categoryId: string,
  skip: number
): Promise<{ products: ProductCardData[]; total: number }> {
  if (typeof categoryId !== "string" || typeof skip !== "number" || !Number.isFinite(skip)) {
    return { products: [], total: 0 };
  }

  const { products, total } = await getProductsByCategoryPage(categoryId, {
    skip: Math.max(0, Math.min(10_000, Math.floor(skip))),
    limit: 5,
  });

  const publicProducts: ProductCardData[] = products.map((product) => ({
    _id: product._id,
    name_en: product.name_en,
    name_ne: product.name_ne,
    unit: product.unit,
    price: product.price,
    imageUrl: product.imageUrl,
    inStock: product.inStock,
  }));

  return { products: publicProducts, total };
}
