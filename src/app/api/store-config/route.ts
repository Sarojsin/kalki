import { NextResponse } from "next/server";
import { getStoreCoords } from "@/lib/config";
import { getDeliverySettings, getPaymentSettings } from "@/lib/settings";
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
    store: getStoreCoords(),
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
