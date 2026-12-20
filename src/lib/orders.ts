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
  /** Sale products come from the separate `sales` collection. */
  kind: "product" | "sale";
  name_en: string;
  name_ne: string;
  unit: string;
  price: number;
  qty: number;
  lineTotal: number;
  /** Old price for a sale item, kept on the order for reference. */
  originalPrice?: number;
}

interface SaleDoc {
  _id: ObjectId;
  name_en: string;
  name_ne?: string;
  unit: string;
  originalPrice: number;
  salePrice: number;
  saleEndsAt: Date | string;
  inStock: boolean;
  active: boolean;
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
 *
 * Items are either normal products or sale products. A sale is only honoured
 * while it is active and before its end time, so an old tab cannot check out
 * at a price that has expired.
 */
export async function priceOrder(
  rawItems: { productId: string; qty: number; kind?: "product" | "sale" }[]
): Promise<PriceResult | PriceError> {
  if (rawItems.length === 0) {
    return { error: "Cart is empty", code: "EMPTY_CART" };
  }

  // Merge duplicate lines and cap quantity. The kind is part of the key so a
  // product and a sale with the same id can never be confused.
  const merged = new Map<
    string,
    { productId: string; kind: "product" | "sale"; qty: number }
  >();
  for (const item of rawItems) {
    const kind = item.kind === "sale" ? "sale" : "product";
    const key = `${kind}:${item.productId}`;
    const existing = merged.get(key);
    merged.set(key, {
      productId: item.productId,
      kind,
      qty: Math.min(99, (existing?.qty ?? 0) + item.qty),
    });
  }

  const entries = [...merged.values()];
  const productIds = entries
    .filter((entry) => entry.kind === "product")
    .map((entry) => new ObjectId(entry.productId));
  const saleIds = entries
    .filter((entry) => entry.kind === "sale")
    .map((entry) => new ObjectId(entry.productId));

  const products = await getCollection<ProductDoc>("products");
  const sales = await getCollection<SaleDoc>("sales");
  const [productDocs, saleDocs] = await Promise.all([
    productIds.length > 0
      ? products.find({ _id: { $in: productIds }, active: true }).toArray()
      : Promise.resolve([] as ProductDoc[]),
    saleIds.length > 0
      ? sales.find({ _id: { $in: saleIds }, active: true }).toArray()
      : Promise.resolve([] as SaleDoc[]),
  ]);

  const productById = new Map(productDocs.map((doc) => [String(doc._id), doc]));
  const saleById = new Map(saleDocs.map((doc) => [String(doc._id), doc]));
  const now = Date.now();
  const items: PricedItem[] = [];

  for (const entry of entries) {
    if (entry.kind === "sale") {
      const sale = saleById.get(entry.productId);
      if (!sale) {
        return {
          error: "One of the sale offers is no longer available",
          code: "SALE_UNAVAILABLE",
        };
      }
      const endsAt =
        sale.saleEndsAt instanceof Date
          ? sale.saleEndsAt.getTime()
          : Date.parse(String(sale.saleEndsAt));
      if (!Number.isFinite(endsAt) || endsAt <= now) {
        return {
          error: `The sale for ${sale.name_en} has ended. Please review your cart.`,
          code: "SALE_ENDED",
        };
      }
      if (!sale.inStock) {
        return {
          error: `${sale.name_en} is out of stock`,
          code: "OUT_OF_STOCK",
        };
      }
      const price = Math.max(0, Math.round(sale.salePrice));
      const originalPrice = Math.round(sale.originalPrice);
      items.push({
        productId: entry.productId,
        kind: "sale",
        name_en: sale.name_en,
        name_ne: sale.name_ne || sale.name_en,
        unit: sale.unit,
        price,
        qty: entry.qty,
        lineTotal: price * entry.qty,
        ...(originalPrice > price ? { originalPrice } : {}),
      });
      continue;
    }

    const product = productById.get(entry.productId);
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
      productId: entry.productId,
      kind: "product",
      name_en: product.name_en,
      name_ne: product.name_ne || product.name_en,
      unit: product.unit,
      price,
      qty: entry.qty,
      lineTotal: price * entry.qty,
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
