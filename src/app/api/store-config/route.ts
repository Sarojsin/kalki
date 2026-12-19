import { NextResponse } from "next/server";
import { getDeliverySettings, getPaymentSettings, getStoreCoords } from "@/lib/settings";
import { isStoreOpen } from "@/lib/storeHours";

export const dynamic = "force-dynamic";

export async function GET() {
  const [delivery, payment] = await Promise.all([
    getDeliverySettings(),
    getPaymentSettings(),
  ]);

  const activeQrs = payment.paymentQrs.filter((qr) => qr.active !== false);
  const storeOpen = isStoreOpen(delivery);

  return NextResponse.json({
    // The same resolver the server uses to validate orders, so the client and
    // the server always measure from the same centre.
    store: await getStoreCoords(),
    delivery: {
      maxRadiusKm: delivery.maxRadiusKm,
      tiers: [...delivery.tiers].sort((a, b) => a.upToKm - b.upToKm),
      freeDeliveryAbove: delivery.freeDeliveryAbove,
      manuallyClosed: delivery.manuallyClosed ?? false,
      storeHours: delivery.storeHours,
    },
    payment: {
      codEnabled: payment.codEnabled,
      qrAvailable: activeQrs.length > 0,
    },
    storeOpen,
  });
}
