"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import Modal from "@/components/admin/Modal";
import ImageUploadField from "@/components/admin/ImageUploadField";
import { formatRs } from "@/lib/format";

interface Product {
  _id: string;
  name_en: string;
  name_ne: string;
  description_en: string;
  description_ne: string;
  categoryId: string | null;
  price: number;
  unit: string;
  imageUrl: string;
  inStock: boolean;
  featured: boolean;
  active: boolean;
  sortOrder: number;
}

interface Category {
  _id: string;
  name_en: string;
}

type Draft = Omit<Product, "_id"> & { _id?: string };

const EMPTY: Draft = {
  name_en: "",
  name_ne: "",
  description_en: "",
  description_ne: "",
  categoryId: null,
  price: 0,
  unit: "1 pc",
  imageUrl: "",
  inStock: true,
  featured: false,
  active: true,
  sortOrder: 0,
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const PAGE_SIZE = 10;

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim().length >= 2) params.set("q", search.trim());
    params.set("page", String(page));
    params.set("limit", String(PAGE_SIZE));

    const [productsResponse, categoriesResponse] = await Promise.all([
      fetch(`/api/products?${params}`),
      fetch("/api/categories"),
    ]);

    const productsBody = await productsResponse.json();
    const categoriesBody = await categoriesResponse.json();

    if (productsResponse.ok) {
      const items: Product[] = productsBody.products ?? [];
      // Deleting the last row of the last page leaves an empty page: step back.
      if (items.length === 0 && page > 1) {
        setPage((current) => Math.max(1, current - 1));
      } else {
        setProducts(items);
        setTotal(productsBody.total ?? items.length);
        setPages(productsBody.pages ?? 1);
      }
    }
    if (categoriesResponse.ok) setCategories(categoriesBody);
    setLoading(false);
  }, [search, page]);

  useEffect(() => {
    const handle = window.setTimeout(load, 250);
    return () => window.clearTimeout(handle);
  }, [load]);

  async function save() {
    if (!draft) return;
    setSaving(true);
    setError("");

    const body = {
      name_en: draft.name_en.trim(),
      name_ne: draft.name_ne.trim(),
      description_en: draft.description_en.trim(),
      description_ne: draft.description_ne.trim(),
      categoryId: draft.categoryId || null,
      price: Number(draft.price) || 0,
      unit: draft.unit.trim() || "1 pc",
      imageUrl: draft.imageUrl.trim(),
      inStock: draft.inStock,
      featured: draft.featured,
      active: draft.active,
      sortOrder: Number(draft.sortOrder) || 0,
    };

    const response = await fetch(
      draft._id ? `/api/products/${draft._id}` : "/api/products",
      {
        method: draft._id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }
    );

    const data = await response.json().catch(() => ({}));
    setSaving(false);

    if (!response.ok) {
      setError(data.error || "Could not save the product");
      return;
    }

    setDraft(null);
    // New products sort to the top, so jump back to the first page.
    if (!draft._id && page !== 1) {
      setPage(1);
    } else {
      load();
    }
  }

  async function remove(product: Product) {
    if (!window.confirm(`Delete "${product.name_en}"?`)) return;
    await fetch(`/api/products/${product._id}`, { method: "DELETE" });
    load();
  }

  async function toggle(product: Product, field: "inStock" | "featured" | "active") {
    const next = !product[field];
    setProducts((current) =>
      current.map((item) =>
        item._id === product._id ? { ...item, [field]: next } : item
      )
    );
    await fetch(`/api/products/${product._id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: next }),
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Products</h1>
          <p className="text-sm text-gray-500">
            Prices and stock shown to customers.
          </p>
        </div>
        <button
          onClick={() => setDraft({ ...EMPTY })}
          className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" /> Add product
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Search products"
          className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm"
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Featured</th>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-gray-500">
                    Loading…
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-gray-500">
                    No products yet.
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                          {product.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={product.imageUrl}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-gray-900">
                            {product.name_en}
                          </p>
                          {product.name_ne && (
                            <p className="truncate text-xs text-gray-500 nepali">
                              {product.name_ne}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-900">
                      {formatRs(product.price)}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">
                      {categories.find((c) => c._id === product.categoryId)
                        ?.name_en ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Toggle
                        on={product.inStock}
                        onLabel="In stock"
                        offLabel="Out"
                        onClick={() => toggle(product, "inStock")}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <Toggle
                        on={product.featured}
                        onLabel="Yes"
                        offLabel="No"
                        onClick={() => toggle(product, "featured")}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <Toggle
                        on={product.active}
                        onLabel="Active"
                        offLabel="Hidden"
                        onClick={() => toggle(product, "active")}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() =>
                            setDraft({
                              _id: product._id,
                              name_en: product.name_en,
                              name_ne: product.name_ne,
                              description_en: product.description_en,
                              description_ne: product.description_ne,
                              categoryId: product.categoryId,
                              price: product.price,
                              unit: product.unit,
                              imageUrl: product.imageUrl,
                              inStock: product.inStock,
                              featured: product.featured,
                              active: product.active,
                              sortOrder: product.sortOrder,
                            })
                          }
                          className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-blue-600"
                          aria-label="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => remove(product)}
                          className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-red-600"
                          aria-label="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-4 py-3 text-sm text-gray-600">
          <span>
            {total === 0
              ? "No products"
              : `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(
                  page * PAGE_SIZE,
                  total
                )} of ${total}`}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1 || loading}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-xs text-gray-500">
              Page {page} of {pages}
            </span>
            <button
              type="button"
              onClick={() => setPage((current) => Math.min(pages, current + 1))}
              disabled={page >= pages || loading}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {draft && (
        <Modal
          title={draft._id ? "Edit product" : "Add product"}
          onClose={() => setDraft(null)}
        >
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Text
                label="Name (English)"
                value={draft.name_en}
                onChange={(value) => setDraft({ ...draft, name_en: value })}
                required
              />
              <Text
                label="Name (Nepali)"
                value={draft.name_ne}
                onChange={(value) => setDraft({ ...draft, name_ne: value })}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <Text
                label="Price (Rs)"
                type="number"
                value={String(draft.price)}
                onChange={(value) => setDraft({ ...draft, price: Number(value) })}
                required
              />
              <Text
                label="Unit"
                value={draft.unit}
                onChange={(value) => setDraft({ ...draft, unit: value })}
                required
              />
              <Text
                label="Sort order"
                type="number"
                value={String(draft.sortOrder)}
                onChange={(value) =>
                  setDraft({ ...draft, sortOrder: Number(value) })
                }
              />
            </div>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-700">
                Category
              </span>
              <select
                value={draft.categoryId ?? ""}
                onChange={(event) =>
                  setDraft({ ...draft, categoryId: event.target.value || null })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="">No category</option>
                {categories.map((category) => (
                  <option key={category._id} value={category._id}>
                    {category.name_en}
                  </option>
                ))}
              </select>
            </label>

            <ImageUploadField
              label="Product image"
              value={draft.imageUrl}
              onChange={(url) => setDraft({ ...draft, imageUrl: url })}
              folder="kalki-store/products"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <Area
                label="Description (English)"
                value={draft.description_en}
                onChange={(value) =>
                  setDraft({ ...draft, description_en: value })
                }
              />
              <Area
                label="Description (Nepali)"
                value={draft.description_ne}
                onChange={(value) =>
                  setDraft({ ...draft, description_ne: value })
                }
              />
            </div>

            <div className="flex flex-wrap gap-4 text-sm">
              <Check
                label="In stock"
                checked={draft.inStock}
                onChange={(value) => setDraft({ ...draft, inStock: value })}
              />
              <Check
                label="Featured"
                checked={draft.featured}
                onChange={(value) => setDraft({ ...draft, featured: value })}
              />
              <Check
                label="Active"
                checked={draft.active}
                onChange={(value) => setDraft({ ...draft, active: value })}
              />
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
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save product"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Toggle({
  on,
  onLabel,
  offLabel,
  onClick,
}: {
  on: boolean;
  onLabel: string;
  offLabel: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
        on ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"
      }`}
    >
      {on ? onLabel : offLabel}
    </button>
  );
}

function Text({
  label,
  value,
  onChange,
  type = "text",
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-gray-700">
        {label}
      </span>
      <input
        type={type}
        value={value}
        required={required}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
      />
    </label>
  );
}

function Area({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-gray-700">
        {label}
      </span>
      <textarea
        value={value}
        rows={3}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
      />
    </label>
  );
}

function Check({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="accent-emerald-600"
      />
      <span className="text-gray-700">{label}</span>
    </label>
  );
}
