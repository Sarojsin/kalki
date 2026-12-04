"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { Loader2, ShieldAlert } from "lucide-react";

/**
 * Rendered when an order URL has no `?t=` token.
 *
 * The token is saved on this device when the order is placed, so we first try
 * to recover it. If there is nothing stored we show the same generic message
 * as a wrong token — never confirming whether the order exists.
 */
export default function RecoverOrder({
  orderId,
  basePath,
}: {
  orderId: string;
  basePath: "order" | "pay";
}) {
  const t = useTranslations("order");
  const router = useRouter();
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(`kalki_order_token:${orderId}`);
    } catch {
      stored = null;
    }

    if (stored) {
      router.replace(
        `/${basePath}/${orderId}?t=${encodeURIComponent(stored)}`
      );
    } else {
      setMissing(true);
    }
  }, [orderId, basePath, router]);

  if (!missing) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <ShieldAlert className="mx-auto h-10 w-10 text-amber-500" />
      <h1 className="mt-4 text-xl font-bold text-gray-900">
        {t("orderNotFound")}
      </h1>
      <p className="mt-2 text-sm text-gray-500">{t("orderNotFoundBody")}</p>
      <Link
        href="/"
        className="mt-6 inline-block rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700"
      >
        {t("contactOwner")}
      </Link>
    </div>
  );
}
