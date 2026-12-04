import { NextResponse, after } from "next/server";
import { getCollection } from "@/lib/db";
import { calculateDelivery } from "@/lib/distance";
import { getStoreCoords } from "@/lib/config";
import { getDeliverySettings, getPaymentSettings } from "@/lib/settings";
import { isStoreOpen } from "@/lib/storeHours";
import { nextOrderNumber } from "@/lib/orderNumber";
import { generateOrderToken } from "@/lib/orderToken";
import { priceOrder, isPriceError, mapLink } from "@/lib/orders";
import { createOrderSchema } from "@/lib/validation";
import { parseJson, jsonError, withErrorHandling } from "@/lib/http";
import { rateLimit, clientIp } from "@/lib/rateLimit";
import { notifyOrder, type NotifiableOrder } from "@/lib/notifyOrder";
import { logger } from "@/lib/logger";

export const POST = withErrorHandling("orders.create", async (request: Request) => {
  const ip = clientIp(request);
  const ipLimit = await rateLimit(`order:ip:${ip}`, 10, 10 * 60_000);
  if (!ipLimit.ok) {
    return jsonError(
      429,
      "Too many orders from this device. Please try again later.",
      "RATE_LIMITED"
    );
  }

  const parsed = await parseJson(request, createOrderSchema);
  if (!parsed.ok) return parsed.response;
  const input = parsed.data;

  const phoneLimit = await rateLimit(
    `order:phone:${input.customer.phone}`,
    5,
    60 * 60_000
  );
  if (!phoneLimit.ok) {
    return jsonError(
      429,
      "Too many orders from this number. Please try again later.",
      "RATE_LIMITED"
    );
  }

  const [deliverySettings, paymentSettings] = await Promise.all([
    getDeliverySettings(),
    getPaymentSettings(),
  ]);

  const storeOpen = isStoreOpen(deliverySettings);
  if (!storeOpen.open) {
    return jsonError(
      409,
      "The store is currently closed. Please order during store hours.",
      "STORE_CLOSED"
    );
  }

  if (input.paymentMethod === "cod" && !paymentSettings.codEnabled) {
    return jsonError(
      400,
      "Cash on delivery is not available right now.",
      "COD_DISABLED"
    );
  }

  const activeQrs = paymentSettings.paymentQrs.filter(
    (qr) => qr.active !== false
  );
  if (input.paymentMethod === "qr" && activeQrs.length === 0) {
    return jsonError(
      400,
      "Online payment is not available right now.",
      "QR_DISABLED"
    );
  }

  const priced = await priceOrder(input.items);
  if (isPriceError(priced)) {
    return jsonError(400, priced.error, priced.code);
  }

  const { lat: storeLat, lng: storeLng } = getStoreCoords();
  const delivery = calculateDelivery(
    input.location.lat,
    input.location.lng,
    priced.itemsTotal,
    deliverySettings,
    storeLat,
    storeLng
  );

  if (!delivery.withinRadius) {
    return jsonError(
      400,
      delivery.error ?? "This location is outside our delivery area.",
      "OUTSIDE_AREA"
    );
  }

  const orders = await getCollection("orders");

  // Idempotency: a retried submit returns the existing order instead of
  // creating a duplicate.
  if (input.idempotencyKey) {
    const existing = await orders.findOne({
      idempotencyKey: input.idempotencyKey,
    });
    if (existing) {
      return NextResponse.json({
        orderId: String(existing._id),
        orderNumber: existing.orderNumber,
        duplicate: true,
      });
    }
  }

  const { token, hash } = generateOrderToken();
  const now = new Date();

  const doc = {
    orderNumber: await nextOrderNumber(now),
    accessTokenHash: hash,
    idempotencyKey: input.idempotencyKey ?? null,
    customer: {
      name: input.customer.name,
      phone: input.customer.phone,
      note: input.customer.note ?? "",
      address: input.customer.address,
    },
    items: priced.items,
    itemsTotal: priced.itemsTotal,
    deliveryDistanceKm: delivery.distanceKm,
    deliveryFee: delivery.deliveryFee,
    freeDelivery: delivery.freeDelivery,
    total: delivery.total,
    location: {
      lat: input.location.lat,
      lng: input.location.lng,
      mapLink: mapLink(input.location.lat, input.location.lng),
    },
    paymentMethod: input.paymentMethod,
    paymentStatus:
      input.paymentMethod === "qr" ? "pending" : "not_required",
    paymentQrUsed: null,
    paymentQrs: activeQrs.map((qr) => ({
      label_en: qr.label_en,
      label_ne: qr.label_ne || qr.label_en,
    })),
    transactionId: null,
    paymentScreenshotPublicId: null,
    status: "new" as const,
    statusHistory: [{ status: "new", at: now, by: "system" }],
    notifications: [],
    notifyAlert: false,
    createdAt: now,
    updatedAt: now,
  };

  let inserted;
  try {
    inserted = await orders.insertOne(doc);
  } catch (error) {
    const mongoError = error as { code?: number; keyPattern?: Record<string, unknown> };
    if (mongoError.code === 11000 && mongoError.keyPattern?.idempotencyKey) {
      const existing = await orders.findOne({
        idempotencyKey: input.idempotencyKey,
      });
      if (existing) {
        return NextResponse.json({
          orderId: String(existing._id),
          orderNumber: existing.orderNumber,
          duplicate: true,
        });
      }
    }
    if (mongoError.code === 11000 && mongoError.keyPattern?.orderNumber) {
      // Extremely unlikely: regenerate and retry once.
      const retryDoc = { ...doc, orderNumber: await nextOrderNumber(new Date()) };
      inserted = await orders.insertOne(retryDoc);
      doc.orderNumber = retryDoc.orderNumber;
    } else {
      throw error;
    }
  }

  const orderId = String(inserted.insertedId);

  const notifiable: NotifiableOrder = { ...doc, _id: inserted.insertedId };

  // Runs after the response is sent, keeping the serverless invocation alive.
  after(async () => {
    await notifyOrder(notifiable, "created");
  });

  logger.info("order.created", {
    orderId,
    orderNumber: doc.orderNumber,
    items: doc.items.length,
    total: doc.total,
    paymentMethod: doc.paymentMethod,
  });

  return NextResponse.json(
    {
      orderId,
      orderNumber: doc.orderNumber,
      token,
      paymentMethod: doc.paymentMethod,
      total: doc.total,
    },
    { status: 201 }
  );
});
