"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Video as VideoIcon,
} from "lucide-react";
import Modal from "@/components/admin/Modal";
import ImageUploadField from "@/components/admin/ImageUploadField";
import { uploadToCloudinary } from "@/lib/uploadClient";

interface Promotion {
  _id: string;
  mediaType: "video" | "image";
  mediaUrl: string;
  posterUrl: string;
  caption_en: string;
  caption_ne: string;
  active: boolean;
  sortOrder: number;
}

type Draft = Omit<Promotion, "_id"> & { _id?: string };

const EMPTY: Draft = {
  mediaType: "image",
  mediaUrl: "",
  posterUrl: "",
  caption_en: "",
  caption_ne: "",
  active: true,
  sortOrder: 0,
};

export default function PromotionsPage() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const response = await fetch("/api/promotions");
    const data = await response.json();
    if (response.ok) setPromotions(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function uploadMedia(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const result = await uploadToCloudinary(file, "kalki-store/promotions");
      setDraft((current) =>
        current ? { ...current, mediaUrl: result.secureUrl } : current
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    if (!draft) return;
    setSaving(true);
    setError("");

    const body = {
      mediaType: draft.mediaType,
      mediaUrl: draft.mediaUrl.trim(),
      posterUrl: draft.posterUrl.trim(),
      caption_en: draft.caption_en.trim(),
      caption_ne: draft.caption_ne.trim(),
      active: draft.active,
      sortOrder: Number(draft.sortOrder) || 0,
    };

    const response = await fetch(
      draft._id ? `/api/promotions/${draft._id}` : "/api/promotions",
      {
        method: draft._id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }
    );

    const data = await response.json().catch(() => ({}));
    setSaving(false);

    if (!response.ok) {
      setError(data.error || "Could not save the promotion");
      return;
    }

    setDraft(null);
    load();
  }

  async function remove(promotion: Promotion) {
    if (!window.confirm("Delete this promotion?")) return;
    await fetch(`/api/promotions/${promotion._id}`, { method: "DELETE" });
    setPromotions((current) =>
      current.filter((item) => item._id !== promotion._id)
    );
  }

  async function toggle(promotion: Promotion) {
    const active = !promotion.active;
    setPromotions((current) =>
      current.map((item) =>
        item._id === promotion._id ? { ...item, active } : item
      )
    );
    await fetch(`/api/promotions/${promotion._id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active }),
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Promotions</h1>
          <p className="text-sm text-gray-500">
            Banners shown on the storefront home page.
          </p>
        </div>
        <button
          onClick={() => setDraft({ ...EMPTY })}
          className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" /> Add promotion
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : promotions.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
          No promotions yet.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {promotions.map((promotion) => (
            <div
              key={promotion._id}
              className="overflow-hidden rounded-xl border border-gray-200 bg-white"
            >
              <div className="relative h-36 bg-gray-900">
                {promotion.mediaType === "video" ? (
                  <video
                    src={promotion.mediaUrl}
                    poster={promotion.posterUrl || undefined}
                    className="h-full w-full object-cover"
                    muted
                    playsInline
                  />
                ) : promotion.mediaUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={promotion.mediaUrl}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : null}
                <span className="absolute left-2 top-2 rounded bg-black/60 p-1 text-white">
                  {promotion.mediaType === "video" ? (
                    <VideoIcon className="h-3.5 w-3.5" />
                  ) : (
                    <ImageIcon className="h-3.5 w-3.5" />
                  )}
                </span>
              </div>

              <div className="space-y-2 p-3">
                <p className="truncate text-sm font-medium text-gray-900">
                  {promotion.caption_en || "(no caption)"}
                </p>
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => toggle(promotion)}
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      promotion.active
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {promotion.active ? "Active" : "Hidden"}
                  </button>
                  <div className="flex gap-1">
                    <button
                      onClick={() =>
                        setDraft({
                          _id: promotion._id,
                          mediaType: promotion.mediaType,
                          mediaUrl: promotion.mediaUrl,
                          posterUrl: promotion.posterUrl,
                          caption_en: promotion.caption_en,
                          caption_ne: promotion.caption_ne,
                          active: promotion.active,
                          sortOrder: promotion.sortOrder,
                        })
                      }
                      className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-blue-600"
                      aria-label="Edit"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => remove(promotion)}
                      className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-red-600"
                      aria-label="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {draft && (
        <Modal
          title={draft._id ? "Edit promotion" : "Add promotion"}
          onClose={() => setDraft(null)}
        >
          <div className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-700">
                Media type
              </span>
              <select
                value={draft.mediaType}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    mediaType: event.target.value as "image" | "video",
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="image">Image</option>
                <option value="video">Video (MP4)</option>
              </select>
            </label>

            <div>
              <span className="mb-1 block text-xs font-medium text-gray-700">
                {draft.mediaType === "video" ? "Video file" : "Image"}
              </span>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50">
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ImageIcon className="h-3.5 w-3.5" />
                )}
                {uploading ? "Uploading…" : "Upload media"}
                <input
                  type="file"
                  accept={draft.mediaType === "video" ? "video/*" : "image/*"}
                  className="hidden"
                  disabled={uploading}
                  onChange={(event) => uploadMedia(event.target.files?.[0])}
                />
              </label>
              <input
                value={draft.mediaUrl}
                onChange={(event) =>
                  setDraft({ ...draft, mediaUrl: event.target.value })
                }
                placeholder="or paste a media URL"
                className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-xs"
              />
            </div>

            {draft.mediaType === "video" && (
              <ImageUploadField
                label="Poster image (required for video)"
                value={draft.posterUrl}
                onChange={(url) => setDraft({ ...draft, posterUrl: url })}
                folder="kalki-store/promotions"
              />
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-gray-700">
                  Caption (English)
                </span>
                <input
                  value={draft.caption_en}
                  onChange={(event) =>
                    setDraft({ ...draft, caption_en: event.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-gray-700">
                  Caption (Nepali)
                </span>
                <input
                  value={draft.caption_ne}
                  onChange={(event) =>
                    setDraft({ ...draft, caption_ne: event.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </label>
            </div>

            <div className="flex items-center gap-4">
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
                disabled={saving || uploading}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save promotion"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
