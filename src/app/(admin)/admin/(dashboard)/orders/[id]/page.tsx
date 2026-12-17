"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BellRing,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  MapPin,
  ReceiptText,
} from "lucide-react";
import { formatKathmanduDateTime, formatRs } from "@/lib/format";

interface OrderItem {
  productId: string;
  name_en: string;
  name_ne?: string;
  unit: string;
  qty: number;
  lineTotal: number;
}

interface Notification {
  channel: string;
  event: string;
  status: string;
  attempts: number;
  error?: string | null;
  sentAt: string;
}

interface AdminOrder {
  _id: string;
  orderNumber: string;
  customer: { name: string; phone: string; note?: string; address?: string };
  items: OrderItem[];
  itemsTotal: number;
  deliveryDistanceKm: number;
  deliveryFee: number;
  total: number;
  location: { lat: number; lng: number; mapLink?: string };
  paymentMethod: "cod" | "qr";
  paymentStatus: string;
  paymentQrUsed?: { label_en: string } | null;
  transactionId?: string | null;
  paymentScreenshotPublicId?: string | null;
  status: string;
  statusHistory?: { status: string; at: string; by?: string; note?: string }[];
  notifications?: Notification[];
  notifyAlert?: boolean;
  createdAt: string;
}

function notificationChannelLabel(channel: string) {
  if (channel === "telegram") return "Telegram · developer";
  if (channel.startsWith("telegram:")) {
    return `Telegram · ${channel.slice("telegram:".length)}`;
  }
  if (channel === "email") return "Email";
  return channel;
}

const NEXT_ACTIONS: Record<string, { value: string; label: string }[]> = {
  new: [
    { value: "confirmed", label: "Confirm order" },
    { value: "cancelled", label: "Cancel order" },
  ],
  confirmed: [
    { value: "out_for_delivery", label: "Out for delivery" },
    { value: "cancelled", label: "Cancel order" },
  ],
  out_for_delivery: [
    { value: "delivered", label: "Mark delivered" },
    { value: "cancelled", label: "Cancel order" },
  ],
  delivered: [],
  cancelled: [],
};

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [order, setOrder] = useState<AdminOrder | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [proofUrl, setProofUrl] = useState("");
  const [newLink, setNewLink] = useState("");

  const load = useCallback(async () => {
    try {
      const response = await fetch(`/api/orders/${id}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to load order");
      setOrder(data);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Failed to load order");
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function act(name: string, run: () => Promise<Response>) {
    setBusy(name);
    setMessage("");
    try {
      const response = await run();
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMessage(data.error || "Action failed");
      } else {
        setMessage("Done.");
        await load();
      }
    } catch {
      setMessage("Action failed");
    } finally {
      setBusy("");
    }
  }

  async function changeStatus(status: string) {
    await act(status, () =>
      fetch(`/api/orders/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      })
    );
  }

  async function reviewPayment(action: "verify" | "reject") {
    await act(action, () =>
      fetch(`/api/orders/${id}/payment-action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      })
    );
  }

  async function resend(event: string) {
    await act(`notify-${event}`, () =>
      fetch(`/api/admin/orders/${id}/notify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event }),
      })
    );
  }

  async function regenerate() {
    setBusy("link");
    setNewLink("");
    try {
      const response = await fetch(`/api/admin/orders/${id}/regenerate-link`, {
        method: "POST",
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.error || "Could not regenerate link");
      } else {
        setNewLink(data.url);
      }
    } finally {
      setBusy("");
    }
  }

  async function showProof() {
    setBusy("proof");
    try {
      const response = await fetch(`/api/admin/orders/${id}/proof-url`);
      const data = await response.json();
      if (response.ok) setProofUrl(data.url);
      else setMessage(data.error || "No screenshot");
    } finally {
      setBusy("");
    }
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4" /> Back to orders
        </Link>
        <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      </div>
    );
  }

  if (!order) {
    return <p className="text-sm text-gray-500">Loading…</p>;
  }

  const actions = NEXT_ACTIONS[order.status] ?? [];
  const paymentLocked =
    order.paymentMethod === "qr" && order.paymentStatus !== "verified";

  return (
    <div className="space-y-5">
      <Link
        href="/admin/orders"
        className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft className="h-4 w-4" /> Back to orders
      </Link>

      {order.notifyAlert && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Both Telegram and email failed for this order. Resend below.
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-mono text-xl font-bold text-gray-900">
            {order.orderNumber}
          </h1>
          <p className="text-xs text-gray-500">
            {formatKathmanduDateTime(order.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => resend("created")}
            disabled={busy !== ""}
            className="flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            {busy === "notify-created" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <BellRing className="h-3.5 w-3.5" />
            )}
            Resend notification
          </button>
          <button
            onClick={regenerate}
            disabled={busy !== ""}
            className="flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            {busy === "link" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Link2 className="h-3.5 w-3.5" />
            )}
            New customer link
          </button>
          <a
            href={`/api/orders/${id}/invoice`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            <ReceiptText className="h-3.5 w-3.5" />
            Print bill
          </a>
        </div>
      </div>

      {message && (
        <div className="rounded-lg bg-gray-100 p-3 text-sm text-gray-700">
          {message}
        </div>
      )}

      {newLink && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">
          <p className="mb-1 font-medium text-amber-800">
            New link (the previous one no longer works):
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 truncate rounded bg-white px-2 py-1 text-xs">
              {newLink}
            </code>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(newLink);
                } catch {
                  // Fallback for contexts where the async Clipboard API is
                  // denied (e.g. insecure contexts): use a temporary textarea.
                  const textarea = document.createElement("textarea");
                  textarea.value = newLink;
                  textarea.style.position = "fixed";
                  textarea.style.opacity = "0";
                  document.body.appendChild(textarea);
                  textarea.select();
                  document.execCommand("copy");
                  document.body.removeChild(textarea);
                }
              }}
              className="rounded p-1.5 text-amber-800 hover:bg-amber-100"
              aria-label="Copy link"
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <section className="rounded-xl border border-gray-200 bg-white p-4">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-900">
              <ReceiptText className="h-4 w-4" /> Items
            </h2>
            <ul className="divide-y divide-gray-100">
              {order.items.map((item) => (
                <li
                  key={item.productId}
                  className="flex items-center justify-between py-2 text-sm"
                >
                  <span className="text-gray-700">
                    {item.name_en}{" "}
                    <span className="text-gray-400">
                      ({item.unit}) × {item.qty}
                    </span>
                  </span>
                  <span className="font-medium text-gray-900">
                    {formatRs(item.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 border-t border-gray-100 pt-3 text-sm">
              <Row label="Items total" value={formatRs(order.itemsTotal)} />
              <Row
                label={`Delivery (${order.deliveryDistanceKm.toFixed(1)} km)`}
                value={formatRs(order.deliveryFee)}
              />
              <div className="flex justify-between pt-1 text-base font-bold">
                <dt>Total</dt>
                <dd>{formatRs(order.total)}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-gray-200 bg-white p-4">
            <h2 className="mb-2 text-sm font-semibold text-gray-900">
              Customer
            </h2>
            <p className="text-sm text-gray-900">{order.customer.name}</p>
            <p className="text-sm text-gray-600">{order.customer.phone}</p>
            {order.customer.address && (
              <p className="mt-1 text-sm text-gray-600">
                {order.customer.address}
              </p>
            )}
            {order.customer.note && (
              <p className="mt-2 rounded bg-gray-50 p-2 text-xs text-gray-600">
                {order.customer.note}
              </p>
            )}
            <a
              href={
                order.location.mapLink ??
                `https://maps.google.com/?q=${order.location.lat},${order.location.lng}`
              }
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline"
            >
              <MapPin className="h-4 w-4" /> Open map
              <ExternalLink className="h-3 w-3" />
            </a>
          </section>

          <section className="rounded-xl border border-gray-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-semibold text-gray-900">
              Notification log
            </h2>
            {order.notifications && order.notifications.length > 0 ? (
              <ul className="space-y-1.5 text-xs">
                {order.notifications.map((entry, index) => (
                  <li
                    key={`${entry.channel}-${entry.event}-${index}`}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="text-gray-600">
                      {notificationChannelLabel(entry.channel)} · {entry.event}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-medium ${
                        entry.status === "sent"
                          ? "bg-emerald-100 text-emerald-700"
                          : entry.status === "partial"
                            ? "bg-amber-100 text-amber-700"
                            : entry.status === "skipped"
                              ? "bg-gray-100 text-gray-600"
                              : "bg-red-100 text-red-700"
                      }`}
                    >
                      {entry.status}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-gray-500">No notifications recorded.</p>
            )}
          </section>
        </div>

        <div className="space-y-4">
          <section className="rounded-xl border border-gray-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-semibold text-gray-900">
              Order status
            </h2>
            <p className="mb-3 inline-block rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
              {order.status.replace(/_/g, " ")}
            </p>
            <div className="space-y-2">
              {actions.map((action) => (
                <button
                  key={action.value}
                  onClick={() => changeStatus(action.value)}
                  disabled={busy !== "" || (action.value === "confirmed" && paymentLocked)}
                  className={`w-full rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-50 ${
                    action.value === "cancelled"
                      ? "border border-red-200 text-red-700 hover:bg-red-50"
                      : "bg-emerald-700 text-white hover:bg-emerald-800"
                  }`}
                >
                  {action.label}
                </button>
              ))}
              {actions.length === 0 && (
                <p className="text-xs text-gray-500">
                  This order is in a final state.
                </p>
              )}
              {paymentLocked && order.status === "new" && (
                <p className="text-xs text-amber-700">
                  Verify the payment before confirming.
                </p>
              )}
            </div>
          </section>

          <section className="rounded-xl border border-gray-200 bg-white p-4">
            <h2 className="mb-2 text-sm font-semibold text-gray-900">Payment</h2>
            <p className="text-sm text-gray-700">
              {order.paymentMethod === "cod" ? "Cash on delivery" : "QR online"}
            </p>
            <p className="text-xs text-gray-500">
              Status: {order.paymentStatus.replace(/_/g, " ")}
            </p>
            {order.paymentMethod === "cod" && order.paymentStatus === "submitted" && (
              <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs font-medium text-amber-800">
                Online payment submitted - verify before the rider collects cash.
              </p>
            )}
            {order.paymentMethod === "cod" && order.paymentStatus === "verified" && (
              <p className="mt-2 rounded-lg bg-emerald-50 p-2 text-xs font-medium text-emerald-800">
                Paid online - do not collect cash.
              </p>
            )}
            {order.transactionId && (
              <p className="mt-1 text-xs text-gray-500">
                Transaction: <span className="font-mono">{order.transactionId}</span>
              </p>
            )}
            {order.paymentQrUsed?.label_en && (
              <p className="mt-1 text-xs text-gray-500">
                Paid via {order.paymentQrUsed.label_en}
              </p>
            )}

            <div className="mt-3 space-y-2">
              {order.paymentScreenshotPublicId && (
                <button
                  onClick={showProof}
                  disabled={busy !== ""}
                  className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                >
                  {busy === "proof" ? "Loading…" : "View screenshot"}
                </button>
              )}

              {proofUrl && (
                <a
                  href={proofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-center text-xs font-medium text-emerald-700 hover:underline"
                >
                  Open screenshot
                </a>
              )}

              {order.paymentStatus === "submitted" && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => reviewPayment("verify")}
                    disabled={busy !== ""}
                    className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    Verify
                  </button>
                  <button
                    onClick={() => reviewPayment("reject")}
                    disabled={busy !== ""}
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          </section>

          {order.statusHistory && order.statusHistory.length > 0 && (
            <section className="rounded-xl border border-gray-200 bg-white p-4">
              <h2 className="mb-2 text-sm font-semibold text-gray-900">
                History
              </h2>
              <ul className="space-y-1.5 text-xs text-gray-600">
                {order.statusHistory.map((entry, index) => (
                  <li key={index}>
                    <span className="font-medium text-gray-800">
                      {entry.status.replace(/_/g, " ")}
                    </span>{" "}
                    · {formatKathmanduDateTime(entry.at)}
                    {entry.by ? ` · ${entry.by}` : ""}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-gray-500">{label}</dt>
      <dd className="text-gray-900">{value}</dd>
    </div>
  );
}
