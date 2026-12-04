import { ObjectId } from "mongodb";
import { getCollection } from "./db";
import { hashesMatch, hashOrderToken } from "./orderToken";

export interface OrderItemRecord {
  productId: string;
  name_en: string;
  name_ne?: string;
  unit: string;
  price: number;
  qty: number;
  lineTotal: number;
}

export interface OrderRecord {
  _id: ObjectId;
  orderNumber: string;
  accessTokenHash: string;
  customer: {
    name: string;
    phone: string;
    note?: string;
    address?: string;
  };
  items: OrderItemRecord[];
  itemsTotal: number;
  deliveryDistanceKm: number;
  deliveryFee: number;
  freeDelivery?: boolean;
  total: number;
  location: { lat: number; lng: number; mapLink?: string };
  paymentMethod: "cod" | "qr";
  paymentStatus: string;
  paymentQrUsed?: { label_en: string; label_ne?: string } | null;
  paymentQrs?: { label_en: string; label_ne?: string }[];
  transactionId?: string | null;
  paymentScreenshotPublicId?: string | null;
  status: string;
  statusHistory?: {
    status: string;
    at: Date | string;
    by?: string;
    note?: string | null;
  }[];
  notifications?: unknown[];
  notifyAlert?: boolean;
  createdAt: Date | string;
  updatedAt?: Date | string;
}

/**
 * Looks up an order by id and verifies the URL token.
 *
 * Returns null for both "missing" and "wrong token" so callers 404 instead of
 * confirming that an order exists.
 */
export async function findOrderByToken(
  orderId: string,
  token: string | null
): Promise<OrderRecord | null> {
  if (!token || !ObjectId.isValid(orderId)) return null;

  const orders = await getCollection("orders");
  const order = await orders.findOne({ _id: new ObjectId(orderId) });
  if (!order) return null;

  const stored = order.accessTokenHash;
  if (typeof stored !== "string") return null;

  const candidate = hashOrderToken(token);
  if (!hashesMatch(stored, candidate)) return null;

  return order as unknown as OrderRecord;
}

export function tokenFromRequest(request: Request): string | null {
  const url = new URL(request.url);
  const queryToken = url.searchParams.get("t");
  if (queryToken) return queryToken;
  return request.headers.get("x-order-token");
}
