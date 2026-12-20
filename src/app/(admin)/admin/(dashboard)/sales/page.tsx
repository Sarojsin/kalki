"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import Modal from "@/components/admin/Modal";
import ImageUploadField from "@/components/admin/ImageUploadField";
import { formatKathmanduDateTime, formatRs } from "@/lib/format";
import {
  countdownParts,
  discountPercent,
  formatCountdown,
  kathmanduLocalToUtcIso,
  saleStatus,
  toKathmanduInputValue,
  type SaleStatus,
} from "@/lib/sale";

interface SaleProduct {
  _id: string;
  name_en: string;
  name_ne: string;
  unit: string;
  imageUrl: string;
  originalPrice: number;
  salePrice: number;
  saleEndsAt: string;
  inStock: boolean;
  active: boolean;
  sortOrder: number;
}

interface Draft {
  _id?: string;
  name_en: string;
  name_ne: string;
  unit: string;
  imageUrl: string;
  originalPrice: number;
  salePrice: number;
  /** Nepal local time, "YYYY-MM-DDTHH:mm". */
  saleEndsAtLocal: string;
  inStock: boolean;
  active: boolean;
  sortOrder: number;
}

function defaultEnd(): string {
  return toKathmanduInputValue(new Date(Date.now() + 24 * 60 * 60 * 1000));
}

function emptyDraft(): Draft {
  return {
    name_en: "",
    name_ne: "",
    unit: "1 pc",
    imageUrl: "",
    originalPrice: 100,
    salePrice: 80,
    saleEndsAtLocal: defaultEnd(),
    inStock: true,
    active: true,
    sortOrder: 0,
  };
}

const STATUS_STYLE: Record<SaleStatus, string> = {
  live: "bg-emerald-100 text-emerald-700",
  ended: "bg-gray-100 text-gray-500",
  hidden: "bg-amber-100 text-amber-700",
  soldOut: "bg-rose-100 text-rose-700",
};

const STATUS_LABEL: Record<SaleStatus, string> = {
  live: "Live",
  ended: "Ended",
  hidden: "Hidden",
  soldOut: "Sold out",
};

export default function SalesPage() {
  const [sales, setSales] = useState<SaleProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => Date.now());

  // Keep the status chips and "ends in" hints fresh.
  useEffect(() => {
    const handle = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(handle);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    const response = await fetch("/api/sales");
    const data = await response.json().catch(() => []);
    if (response.ok && Array.isArray(data)) setSales(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const preview = useMemo(() => {
    if (!draft) return null;
    const percent = discountPercent(
      Number(draft.originalPrice),
      Number(draft.salePrice)
    );
    const iso = kathmanduLocalToUtcIso(draft.saleEndsAtLocal);
    return {
      percent,
      endsAt: iso,
      validPrice:
        Number(draft.salePrice) < Number(draft.originalPrice) &&
        Number(draft.originalPrice) > 0 &&
        Number(draft.salePrice) >= 0,
    };
  }, [draft]);

  async function save() {
    if (!draft) return;
    setSaving(true);
    setError("");

    const endsAt = kathmanduLocalToUtcIso(draft.saleEndsAtLocal);
    if (!endsAt) {
      setSaving(false);
      setError("Enter the date and time the sale ends.");
      return;
    }
    if (
      Number(draft.salePrice) >= Number(draft.originalPrice) ||
      Number(draft.originalPrice) <= 0 ||
      Number(draft.salePrice) < 0
    ) {
      setSaving(false);
      setError("Sale price must be lower than the original price.");
      return;
    }

    const body = {
      name_en: draft.name_en.trim(),
      name_ne: draft.name_ne.trim(),
      unit: draft.unit.trim() || "1 pc",
      imageUrl: draft.imageUrl.trim(),
      originalPrice: Math.round(Number(draft.originalPrice) || 0),
      salePrice: Math.round(Number(draft.salePrice) || 0),
      saleEndsAt: endsAt,
      inStock: draft.inStock,
      active: draft.active,
      sortOrder: Number(draft.sortOrder) || 0,
    };

    const response = await fetch(
      draft._id ? `/api/sales/${draft._id}` : "/api/sales",
      {
        method: draft._id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }
    );
    const data = await response.json().catch(() => ({}));
    setSaving(false);

    if (!response.ok) {
      setError(data.error || "Could not save the sale product");
      return;
    }

    setDraft(null);
    load();
  }

  async function remove(sale: SaleProduct) {
    if (!window.confirm(`Delete "${sale.name_en}" from sale products?`)) return;
    await fetch(`/api/sales/${sale._id}`, { method: "DELETE" });
    setSales((current) => current.filter((item) => item._id !== sale._id));
  }

  async function toggle(sale: SaleProduct, key: "active" | "inStock") {
    const value = !sale[key];
    setSales((current) =>
      current.map((item) =>
        item._id === sale._id ? { ...item, [key]: value } : item
      )
    );
    await fetch(`/api/sales/${sale._id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [key]: value }),
    });
  }

  function edit(sale: SaleProduct) {
    setError("");
    setDraft({
      _id: sale._id,
      name_en: sale.name_en,
      name_ne: sale.name_ne,
      unit: sale.unit,
      imageUrl: sale.imageUrl,
      originalPrice: sale.originalPrice,
      salePrice: sale.salePrice,
      saleEndsAtLocal: toKathmanduInputValue(sale.saleEndsAt),
      inStock: sale.inStock,
      active: sale.active,
      sortOrder: sale.sortOrder,
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Sale products</h1>
          <p className="text-sm text-gray-500">
            Separate discounted offers shown in the &quot;On sale&quot; section
            on the home page. They are not part of the normal product catalogue.
          </p>
        </div>
        <button
          onClick={() => {
            setError("");
            setDraft(emptyDraft());
          }}
          className="flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          <Plus className="h-4 w-4" /> Add sale product
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Loading...</p>
      ) : sales.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
          No sale products yet.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sales.map((sale) => {
            const status = saleStatus(sale, now);
            const percent = discountPercent(sale.originalPrice, sale.salePrice);
            const endsAt = Date.parse(sale.saleEndsAt);
            const countdown = formatCountdown(countdownParts(endsAt, now));
            return (
              <div
                key={sale._id}
                className="overflow-hidden rounded-xl border border-gray-200 bg-white"
              >
                <div className="relative h-36 bg-white">
                  {sale.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={sale.imageUrl}
                      alt=""
                      className="h-full w-full object-contain p-2"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-gray-50 text-xs text-gray-400">
                      No image
                    </div>
                  )}
                  {percent > 0 && (
                    <span className="absolute left-2 top-2 rounded-full bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white">
                      -{percent}%
                    </span>
                  )}
                </div>

                <div className="space-y-2 p-3">
                  <p className="truncate text-sm font-medium text-gray-900">
                    {sale.name_en}
                  </p>
                  <p className="truncate text-xs text-gray-500">
                    {sale.unit}
                    {sale.name_ne ? ` · ${sale.name_ne}` : ""}
                  </p>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-sm font-bold text-rose-700">
                      {formatRs(sale.salePrice)}
                    </span>
                    <span className="text-xs text-gray-400 line-through">
                      {formatRs(sale.originalPrice)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">
                    Ends {formatKathmanduDateTime(sale.saleEndsAt)}
                    {status === "live" && (
                      <span className="ml-1 font-medium text-emerald-700">
                        · {countdown} left
                      </span>
                    )}
                  </p>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[status]}`}
                      >
                        {STATUS_LABEL[status]}
                      </span>
                      <button
                        onClick={() => toggle(sale, "active")}
                        className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600 hover:bg-gray-200"
                      >
                        {sale.active ? "Hide" : "Show"}
                      </button>
                      <button
                        onClick={() => toggle(sale, "inStock")}
                        className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600 hover:bg-gray-200"
                      >
                        {sale.inStock ? "Mark sold out" : "Mark in stock"}
                      </button>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        onClick={() => edit(sale)}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-blue-600"
                        aria-label="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => remove(sale)}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-red-600"
                        aria-label="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {draft && (
        <Modal
          title={draft._id ? "Edit sale product" : "Add sale product"}
          onClose={() => setDraft(null)}
        >
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-gray-700">
                  Name (English)
                </span>
                <input
                  value={draft.name_en}
                  onChange={(event) =>
                    setDraft({ ...draft, name_en: event.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-gray-700">
                  Name (Nepali)
                </span>
                <input
                  value={draft.name_ne}
                  onChange={(event) =>
                    setDraft({ ...draft, name_ne: event.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-700">
                Unit
              </span>
              <input
                value={draft.unit}
                onChange={(event) =>
                  setDraft({ ...draft, unit: event.target.value })
                }
                placeholder="e.g. 1 kg, 1 L, 1 pc"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </label>

            <ImageUploadField
              label="Image"
              value={draft.imageUrl}
              onChange={(url) => setDraft({ ...draft, imageUrl: url })}
              folder="kalki-store/sales"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-gray-700">
                  Original price (Rs)
                </span>
                <input
                  type="number"
                  min={1}
                  value={draft.originalPrice}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      originalPrice: Number(event.target.value),
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-gray-700">
                  Sale price (Rs)
                </span>
                <input
                  type="number"
                  min={0}
                  value={draft.salePrice}
                  onChange={(event) =>
                    setDraft({ ...draft, salePrice: Number(event.target.value) })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-700">
                Sale ends (Nepal time)
              </span>
              <input
                type="datetime-local"
                value={draft.saleEndsAtLocal}
                onChange={(event) =>
                  setDraft({ ...draft, saleEndsAtLocal: event.target.value })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </label>

            {preview && (
              <div className="rounded-lg border border-rose-100 bg-rose-50 p-3 text-sm">
                {preview.validPrice && preview.endsAt ? (
                  <p className="text-rose-800">
                    Customers see{" "}
                    <strong>{formatRs(draft.salePrice)}</strong>{" "}
                    <span className="text-gray-500 line-through">
                      {formatRs(draft.originalPrice)}
                    </span>{" "}
                    · {preview.percent}% off · ends{" "}
                    {formatKathmanduDateTime(preview.endsAt)}
                    {Date.parse(preview.endsAt) <= now && (
                      <span className="block text-xs font-medium text-red-600">
                        This end time is in the past. Pick a future date and
                        time to make the sale live.
                      </span>
                    )}
                  </p>
                ) : (
                  <p className="text-red-700">
                    Sale price must be lower than the original price.
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={draft.inStock}
                  onChange={(event) =>
                    setDraft({ ...draft, inStock: event.target.checked })
                  }
                  className="accent-emerald-600"
                />
                <span className="text-gray-700">In stock</span>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={draft.active}
                  onChange={(event) =>
                    setDraft({ ...draft, active: event.target.checked })
                  }
                  className="accent-emerald-600"
                />
                <span className="text-gray-700">Active (show on storefront)</span>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <span className="text-gray-700">Sort order</span>
                <input
                  type="number"
                  value={draft.sortOrder}
                  onChange={(event) =>
                    setDraft({ ...draft, sortOrder: Number(event.target.value) })
                  }
                  className="w-20 rounded-lg border border-gray-300 px-2 py-1 text-sm"
                />
              </label>
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
              <button
                onClick={() => setDraft(null)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={save}
                disabled={saving}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save sale product"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
