import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { CheckCircle2, Clock, MapPin, ReceiptText, XCircle } from "lucide-react";
import RememberToken from "@/components/order/RememberToken";
import RecoverOrder from "@/components/order/RecoverOrder";
import SendOrderToWhatsApp from "@/components/order/SendOrderToWhatsApp";
import { findOrderByToken } from "@/lib/orderAccess";
import { readOrderToken } from "@/lib/orderToken";
import { getPaymentSettings, getStoreProfile } from "@/lib/settings";
import { buildCustomerWhatsAppMessage } from "@/lib/orderMessage";
import { whatsappOrderHref } from "@/lib/chatLinks";
import { formatKathmanduDateTime, formatRs } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

const STATUS_KEY: Record<string, string> = {
  new: "statusNew",
  confirmed: "statusConfirmed",
  out_for_delivery: "statusOutForDelivery",
  delivered: "statusDelivered",
  cancelled: "statusCancelled",
};

const PAYMENT_KEY: Record<string, string> = {
  not_required: "paymentNotRequired",
  pending: "paymentPending",
  submitted: "paymentSubmitted",
  verified: "paymentVerified",
  rejected: "paymentRejected",
};

export default async function OrderPage({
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
    return <RecoverOrder orderId={orderId} basePath="order" />;
  }

  const order = await findOrderByToken(orderId, token);
  if (!order) notFound();

  const [t, common, payment, profile] = await Promise.all([
    getTranslations("order"),
    getTranslations("common"),
    getPaymentSettings(),
    getStoreProfile(),
  ]);

  // Built from the stored order, so the shop receives the same items and totals
  // the customer is looking at. Capped and encoded in the helpers; a missing or
  // unrecognised shop number yields no link and the order stays untouched.
  const whatsappUrl = whatsappOrderHref(
    profile.whatsapp,
    buildCustomerWhatsAppMessage({ ...order, _id: String(order._id) })
  );

  const statusLabel = t((STATUS_KEY[order.status] ?? "statusNew") as never);
  // Already keyed on paymentStatus, so a cash order that was paid online reads
  // "Payment verified" rather than "Pay on delivery".
  const paymentLabel = t(
    (PAYMENT_KEY[order.paymentStatus] ?? "paymentPending") as never
  );

  // The pay page only makes sense while at least one QR is published; hiding the
  // button when the shop has none prevents a dead end for cash customers.
  const hasQr = payment.paymentQrs.some(
    (qr) => qr.active !== false && qr.imageUrl.trim() !== ""
  );

  // Cash-on-delivery orders start at `not_required`, so the online option has to
  // follow the payment state rather than the method chosen at checkout.
  const needsPayment =
    hasQr &&
    (order.paymentStatus === "not_required" ||
      order.paymentStatus === "pending") &&
    order.status !== "cancelled" &&
    order.status !== "delivered";

  const isCod = order.paymentMethod === "cod";

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <RememberToken orderId={orderId} token={token} />

      <div className="mb-6 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h1 className="mt-3 text-2xl font-bold text-gray-900">{t("title")}</h1>
        <p className="mt-1 text-sm text-gray-600">{t("placed")}</p>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <span className="text-sm text-gray-500">{t("orderNumber")}</span>
          <span className="font-mono text-sm font-bold text-gray-900">
            {order.orderNumber}
          </span>
        </div>

        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-gray-500">{t("orderStatus")}</dt>
            <dd className="font-medium text-gray-900">{statusLabel}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-gray-500">{t("paymentStatus")}</dt>
            <dd
              className={`font-medium ${
                order.paymentStatus === "verified"
                  ? "text-emerald-700"
                  : order.paymentStatus === "rejected"
                    ? "text-red-600"
                    : "text-amber-700"
              }`}
            >
              {paymentLabel}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-gray-500">{t("placedAt")}</dt>
            <dd className="text-gray-700">
              {formatKathmanduDateTime(order.createdAt)}
            </dd>
          </div>
        </dl>

        {needsPayment && (
          <>
            <Link
              href={`/pay/${orderId}?t=${encodeURIComponent(token)}`}
              className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              <Clock className="h-4 w-4" />
              {isCod ? t("openPaymentOnline") : t("openPayment")}
            </Link>
            {isCod && (
              <p className="mt-2 text-center text-xs text-gray-500">
                {t("codHint")}
              </p>
            )}
          </>
        )}
      </div>

      <SendOrderToWhatsApp
        href={whatsappUrl}
        label={t("sendWhatsApp")}
        hint={t("whatsappHint")}
        pressSend={t("whatsappPressSend")}
        unavailable={t("whatsappUnavailable")}
      />

      <div className="mt-4 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-3 text-base font-bold text-gray-900">{t("items")}</h2>
        <ul className="divide-y divide-gray-100">
          {order.items.map((item) => (
            <li
              key={item.productId}
              className="flex items-center justify-between gap-3 py-2 text-sm"
            >
              <span className="min-w-0 break-words text-gray-700">
                {locale === "ne" && item.name_ne ? item.name_ne : item.name_en}
                <span className="text-gray-400"> × {item.qty}</span>
              </span>
              <span className="shrink-0 font-medium text-gray-900">
                {formatRs(item.lineTotal)}
              </span>
            </li>
          ))}
        </ul>

        <dl className="mt-3 space-y-1.5 border-t border-gray-100 pt-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-500">{common("itemsTotal")}</dt>
            <dd className="text-gray-900">{formatRs(order.itemsTotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">{common("deliveryFee")}</dt>
            <dd className="text-gray-900">{formatRs(order.deliveryFee)}</dd>
          </div>
          <div className="flex justify-between border-t border-gray-100 pt-2 text-base font-bold">
            <dt>{common("grandTotal")}</dt>
            <dd>{formatRs(order.total)}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-4 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-2 text-base font-bold text-gray-900">
          {t("deliveryDetails")}
        </h2>
        <p className="text-sm text-gray-700">
          {order.customer.name} · {order.customer.phone}
        </p>
        {order.customer.address && (
          <p className="mt-1 text-sm text-gray-600">{order.customer.address}</p>
        )}
        {order.customer.note && (
          <p className="mt-1 text-xs text-gray-500">{order.customer.note}</p>
        )}
        <a
          href={
            order.location.mapLink ??
            `https://maps.google.com/?q=${order.location.lat},${order.location.lng}`
          }
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-800"
        >
          <MapPin className="h-4 w-4" />
          {t("mapLink")}
        </a>
      </div>

      {order.status === "cancelled" && (
        <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          <XCircle className="h-4 w-4" />
          {t("statusCancelled")}
        </div>
      )}

      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <a
          href={`/api/orders/${orderId}/invoice?t=${encodeURIComponent(token)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <ReceiptText className="h-4 w-4" />
          {t("downloadBill")}
        </a>
        <Link
          href="/"
          className="inline-block rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          {common("home")}
        </Link>
      </div>
    </div>
  );
}
