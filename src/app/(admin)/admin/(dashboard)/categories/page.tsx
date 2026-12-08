"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import Modal from "@/components/admin/Modal";
import ImageUploadField from "@/components/admin/ImageUploadField";

interface Category {
  _id: string;
  name_en: string;
  name_ne: string;
  slug: string;
  imageUrl: string;
  sortOrder: number;
  active: boolean;
}

type Draft = Omit<Category, "_id"> & { _id?: string };

const EMPTY: Draft = {
  name_en: "",
  name_ne: "",
  slug: "",
  imageUrl: "",
  sortOrder: 0,
  active: true,
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const PAGE_SIZE = 10;
  const total = categories.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const paged = categories.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const load = useCallback(async () => {
    setLoading(true);
    const response = await fetch("/api/categories");
    const data = await response.json();
    if (response.ok) setCategories(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function save() {
    if (!draft) return;
    setSaving(true);
    setError("");

    const body = {
      name_en: draft.name_en.trim(),
      name_ne: draft.name_ne.trim(),
      slug: draft.slug.trim() || slugify(draft.name_en),
      imageUrl: draft.imageUrl.trim(),
      sortOrder: Number(draft.sortOrder) || 0,
      active: draft.active,
    };

    const response = await fetch(
      draft._id ? `/api/categories/${draft._id}` : "/api/categories",
      {
        method: draft._id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }
    );

    const data = await response.json().catch(() => ({}));
    setSaving(false);

    if (!response.ok) {
      setError(data.error || "Could not save the category");
      return;
    }

    setDraft(null);
    load();
  }

  async function remove(category: Category) {
    if (!window.confirm(`Delete "${category.name_en}"?`)) return;
    const response = await fetch(`/api/categories/${category._id}`, {
      method: "DELETE",
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      window.alert(data.error || "Could not delete the category");
      return;
    }
    setCategories((current) =>
      current.filter((item) => item._id !== category._id)
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Categories</h1>
          <p className="text-sm text-gray-500">
            Group products so customers can browse.
          </p>
        </div>
        <button
          onClick={() => setDraft({ ...EMPTY })}
          className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" /> Add category
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-gray-500">
                    Loading…
                  </td>
                </tr>
              ) : categories.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-gray-500">
                    No categories yet.
                  </td>
                </tr>
              ) : (
                paged.map((category) => (
                  <tr key={category._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                          {category.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={category.imageUrl}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">
                            {category.name_en}
                          </p>
                          {category.name_ne && (
                            <p className="text-xs text-gray-500 nepali">
                              {category.name_ne}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">
                      {category.slug}
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {category.sortOrder}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          category.active
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {category.active ? "Active" : "Hidden"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() =>
                            setDraft({
                              _id: category._id,
                              name_en: category.name_en,
                              name_ne: category.name_ne,
                              slug: category.slug,
                              imageUrl: category.imageUrl,
                              sortOrder: category.sortOrder,
                              active: category.active,
                            })
                          }
                          className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-blue-600"
                          aria-label="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => remove(category)}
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
              ? "No categories"
              : `Showing ${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(
                  currentPage * PAGE_SIZE,
                  total
                )} of ${total}`}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage(Math.max(1, currentPage - 1))}
              disabled={currentPage <= 1 || loading}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-xs text-gray-500">
              Page {currentPage} of {pages}
            </span>
            <button
              type="button"
              onClick={() => setPage(Math.min(pages, currentPage + 1))}
              disabled={currentPage >= pages || loading}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {draft && (
        <Modal
          title={draft._id ? "Edit category" : "Add category"}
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
                    setDraft({
                      ...draft,
                      name_en: event.target.value,
                      slug: draft._id
                        ? draft.slug
                        : slugify(event.target.value),
                    })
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

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-gray-700">
                  Slug
                </span>
                <input
                  value={draft.slug}
                  onChange={(event) =>
                    setDraft({ ...draft, slug: slugify(event.target.value) })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-gray-700">
                  Sort order
                </span>
                <input
                  type="number"
                  value={draft.sortOrder}
                  onChange={(event) =>
                    setDraft({ ...draft, sortOrder: Number(event.target.value) })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </label>
            </div>

            <ImageUploadField
              label="Category image"
              value={draft.imageUrl}
              onChange={(url) => setDraft({ ...draft, imageUrl: url })}
              folder="kalki-store/categories"
            />

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={draft.active}
                onChange={(event) =>
                  setDraft({ ...draft, active: event.target.checked })
                }
                className="accent-emerald-600"
              />
              <span className="text-gray-700">Active</span>
            </label>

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
                {saving ? "Saving…" : "Save category"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
