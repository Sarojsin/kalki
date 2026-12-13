import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import PaymentForm from "@/components/payment/PaymentForm";
import RememberToken from "@/components/order/RememberToken";
import RecoverOrder from "@/components/order/RecoverOrder";
import { findOrderByToken } from "@/lib/orderAccess";
import { readOrderToken } from "@/lib/orderToken";
import { getPaymentSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function PayPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; orderId: string }>;
  searchParams: Promise<{ t?: string | string[] }>;
}) {
  const { locale, orderId } = await params;
  setRequestLocale(locale);

  const { t: rawToken } = await searchParams;
  const token = readOrderToken(rawToken);

  if (!token) {
    return <RecoverOrder orderId={orderId} basePath="pay" />;
  }

  const order = await findOrderByToken(orderId, token);
  if (!order) notFound();

  const [t, common, settings] = await Promise.all([
    getTranslations("pay"),
    getTranslations("common"),
    getPaymentSettings(),
  ]);

  const qrs = settings.paymentQrs
    .filter((qr) => qr.active !== false)
    .map((qr) => ({
      label_en: qr.label_en,
      label_ne: qr.label_ne,
      imageUrl: qr.imageUrl,
      accountDetails: qr.accountDetails,
    }));

  const settled =
    order.paymentStatus === "verified" ||
    order.paymentStatus === "rejected" ||
    order.paymentStatus === "submitted" ||
    order.status === "cancelled";

  return (
    <div className="mx-auto max-w-xl px-4 py-8 sm:px-6">
      <RememberToken orderId={orderId} token={token} />

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t("title")}</h1>
        <p className="mt-1 text-sm text-gray-600">{t("subtitle")}</p>
        <p className="mt-2 font-mono text-xs text-gray-400">
          {order.orderNumber}
        </p>
      </div>

      {order.paymentMethod === "cod" && !settled && (
        <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          {t("codOptional")}
        </p>
      )}

      {order.paymentStatus === "verified" && (
        <StatusCard
          tone="success"
          icon={<CheckCircle2 className="h-6 w-6" />}
          title={t("alreadyVerified")}
          action={{ href: `/order/${orderId}?t=${encodeURIComponent(token)}`, label: common("home") }}
        />
      )}

      {order.paymentStatus === "rejected" && (
        <StatusCard
          tone="error"
          icon={<XCircle className="h-6 w-6" />}
          title={t("paymentRejected")}
          action={{ href: `/order/${orderId}?t=${encodeURIComponent(token)}`, label: t("instructions") }}
        />
      )}

      {order.paymentStatus === "submitted" && (
        <StatusCard
          tone="pending"
          icon={<Clock className="h-6 w-6" />}
          title={t("awaitingVerification")}
          action={{ href: `/order/${orderId}?t=${encodeURIComponent(token)}`, label: common("home") }}
        />
      )}

      {!settled && (
        <PaymentForm
          orderId={orderId}
          token={token}
          amount={order.total}
          qrs={qrs}
        />
      )}

      {order.status === "cancelled" && (
        <StatusCard
          tone="error"
          icon={<XCircle className="h-6 w-6" />}
          title={t("paymentRejected")}
          action={{ href: `/order/${orderId}?t=${encodeURIComponent(token)}`, label: common("home") }}
        />
      )}
    </div>
  );
}

function StatusCard({
  tone,
  icon,
  title,
  action,
}: {
  tone: "success" | "error" | "pending";
  icon: React.ReactNode;
  title: string;
  action: { href: string; label: string };
}) {
  const tones = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    error: "border-red-200 bg-red-50 text-red-800",
    pending: "border-amber-200 bg-amber-50 text-amber-800",
  } as const;

  return (
    <div className={`rounded-xl border p-5 text-center ${tones[tone]}`}>
      <div className="mx-auto mb-2 flex justify-center">{icon}</div>
      <p className="text-sm font-semibold">{title}</p>
      <Link
        href={action.href}
        className="mt-4 inline-block rounded-lg bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
      >
        {action.label}
      </Link>
    </div>
  );
}
