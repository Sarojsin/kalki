import { ObjectId } from "mongodb";
import { getCollection } from "./db";

export interface ProductDoc {
  _id: ObjectId;
  name_en: string;
  name_ne: string;
  unit: string;
  price: number;
  imageUrl?: string;
  inStock: boolean;
  active: boolean;
}

export interface PricedItem {
  productId: string;
  name_en: string;
  name_ne: string;
  unit: string;
  price: number;
  qty: number;
  lineTotal: number;
}

export interface PriceResult {
  items: PricedItem[];
  itemsTotal: number;
}

export type PriceError = { error: string; code: string };

export function isPriceError(value: unknown): value is PriceError {
  return Boolean(value && typeof value === "object" && "error" in value);
}

/**
 * Recomputes the cart from the database. Browser-sent prices, totals and
 * names are ignored entirely.
 */
export async function priceOrder(
  rawItems: { productId: string; qty: number }[]
): Promise<PriceResult | PriceError> {
  if (rawItems.length === 0) {
    return { error: "Cart is empty", code: "EMPTY_CART" };
  }

  // Merge duplicate product ids and cap quantity.
  const merged = new Map<string, number>();
  for (const item of rawItems) {
    merged.set(item.productId, (merged.get(item.productId) ?? 0) + item.qty);
  }
  for (const [id, qty] of merged) {
    merged.set(id, Math.min(99, qty));
  }

  const ids = [...merged.keys()].map((id) => new ObjectId(id));
  const products = await getCollection<ProductDoc>("products");
  const docs = await products
    .find({ _id: { $in: ids }, active: true })
    .toArray();

  const byId = new Map(docs.map((doc) => [String(doc._id), doc]));
  const items: PricedItem[] = [];

  for (const [productId, qty] of merged) {
    const product = byId.get(productId);
    if (!product) {
      return {
        error: "One of the products is no longer available",
        code: "PRODUCT_UNAVAILABLE",
      };
    }
    if (!product.inStock) {
      return {
        error: `${product.name_en} is out of stock`,
        code: "OUT_OF_STOCK",
      };
    }

    const price = Math.max(0, Math.round(product.price));
    items.push({
      productId,
      name_en: product.name_en,
      name_ne: product.name_ne || product.name_en,
      unit: product.unit,
      price,
      qty,
      lineTotal: price * qty,
    });
  }

  const itemsTotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  return { items, itemsTotal };
}

export function mapLink(lat: number, lng: number): string {
  return `https://maps.google.com/?q=${lat},${lng}`;
}

export const ORDER_STATUSES = [
  "new",
  "confirmed",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  new: ["confirmed", "cancelled"],
  confirmed: ["out_for_delivery", "cancelled"],
  out_for_delivery: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from]?.includes(to) ?? false;
}
