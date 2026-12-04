"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CreditCard,
  FileText,
  Package,
  ShoppingBag,
} from "lucide-react";
import { formatKathmanduDateTime, formatRs } from "@/lib/format";

interface RecentOrder {
  _id: string;
  orderNumber: string;
  customer: { name: string; phone: string };
  total: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
}

interface Stats {
  totalOrders: number;
  totalProducts: number;
  pendingOrders: number;
  awaitingPayment: number;
  notifyAlerts: number;
  recentOrders: RecentOrder[];
}

export default function OverviewPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/stats")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Failed to load");
        setStats(data);
      })
      .catch((reason) => setError(reason.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (!stats) {
    return <p className="text-sm text-gray-500">Loading…</p>;
  }

  const cards = [
    {
      label: "Total orders",
      value: stats.totalOrders,
      icon: ShoppingBag,
      tone: "bg-emerald-50 text-emerald-700",
      href: "/admin/orders",
    },
    {
      label: "New orders",
      value: stats.pendingOrders,
      icon: FileText,
      tone: "bg-blue-50 text-blue-700",
      href: "/admin/orders?status=new",
    },
    {
      label: "Awaiting payment",
      value: stats.awaitingPayment,
      icon: CreditCard,
      tone: "bg-amber-50 text-amber-700",
      href: "/admin/orders?payment=submitted",
    },
    {
      label: "Products",
      value: stats.totalProducts,
      icon: Package,
      tone: "bg-purple-50 text-purple-700",
      href: "/admin/products",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Overview</h1>
        <p className="text-sm text-gray-500">
          Everything happening in your store right now.
        </p>
      </div>

      {stats.notifyAlerts > 0 && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">
              {stats.notifyAlerts} order(s) failed to notify you
            </p>
            <p>
              Telegram and email both failed. Open the order and resend the
              notification.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="rounded-xl border border-gray-200 bg-white p-4 hover:shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-gray-500">{card.label}</p>
                <p className="mt-1 text-2xl font-bold text-gray-900">
                  {card.value}
                </p>
              </div>
              <span className={`rounded-full p-2.5 ${card.tone}`}>
                <card.icon className="h-5 w-5" />
              </span>
            </div>
          </Link>
        ))}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-gray-900">Recent orders</h2>
          <Link
            href="/admin/orders"
            className="text-xs font-medium text-emerald-700 hover:underline"
          >
            View all
          </Link>
        </div>

        {stats.recentOrders.length === 0 ? (
          <p className="p-6 text-sm text-gray-500">No orders yet.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {stats.recentOrders.map((order) => (
              <li key={order._id}>
                <Link
                  href={`/admin/orders/${order._id}`}
                  className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-gray-50"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-gray-900">
                      {order.orderNumber}
                    </p>
                    <p className="truncate text-xs text-gray-500">
                      {order.customer.name} · {order.customer.phone}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-gray-900">
                      {formatRs(order.total)}
                    </p>
                    <p className="text-[11px] text-gray-400">
                      {formatKathmanduDateTime(order.createdAt)}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
