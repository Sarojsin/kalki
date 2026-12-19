"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, Upload } from "lucide-react";
import { compressImage } from "@/lib/imageCompress";
import { formatRs } from "@/lib/format";
import { imageSrc } from "@/lib/images";

export interface PaymentQr {
  label_en: string;
  label_ne?: string;
  imageUrl: string;
  accountDetails?: string;
}

export default function PaymentForm({
  orderId,
  token,
  amount,
  qrs,
}: {
  orderId: string;
  token: string;
  amount: number;
  qrs: PaymentQr[];
}) {
  const t = useTranslations("pay");
  const router = useRouter();

  const [selectedQr, setSelectedQr] = useState(qrs[0]?.label_en ?? "");
  const [transactionId, setTransactionId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const query = `?t=${encodeURIComponent(token)}`;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");

    if (!transactionId.trim() && !file) {
      setError(t("proofRequired"));
      return;
    }

    setSubmitting(true);

    try {
      let screenshotPublicId: string | undefined;

      if (file) {
        setPreparing(true);
        const dataUrl = await compressImage(file);
        setPreparing(false);

        const uploadResponse = await fetch(
          `/api/orders/${orderId}/proof${query}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ file: dataUrl }),
          }
        );

        const uploadData = await uploadResponse.json();
        if (!uploadResponse.ok) {
          setError(uploadData.error || t("submitFailed"));
          setSubmitting(false);
          return;
        }
        screenshotPublicId = uploadData.publicId;
      }

      const response = await fetch(
        `/api/orders/${orderId}/payment${query}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            transactionId: transactionId.trim() || undefined,
            screenshotPublicId,
            qrLabel: selectedQr || undefined,
          }),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        setError(data.error || t("submitFailed"));
        setSubmitting(false);
        return;
      }

      router.refresh();
    } catch {
      setError(t("submitFailed"));
      setSubmitting(false);
      setPreparing(false);
    }
  }

  if (qrs.length === 0) {
    return (
      <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
        {t("noQr")}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
        <p className="text-xs font-medium text-emerald-800">{t("amountDue")}</p>
        <p className="text-3xl font-bold text-emerald-900">{formatRs(amount)}</p>
      </div>

      <div className="space-y-3">
        {qrs.map((qr) => {
          const active = selectedQr === qr.label_en;
          return (
            <label
              key={qr.label_en}
              className={`flex cursor-pointer items-center gap-4 rounded-xl border p-3 ${
                active
                  ? "border-emerald-500 bg-emerald-50"
                  : "border-gray-200 bg-white"
              }`}
            >
              <input
                type="radio"
                name="qr"
                checked={active}
                onChange={() => setSelectedQr(qr.label_en)}
                className="accent-emerald-600"
              />
              {qr.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageSrc(qr.imageUrl, 256)}
                  alt={qr.label_en}
                  className="h-16 w-16 rounded-lg border border-gray-200 bg-white object-contain sm:h-20 sm:w-20"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900">
                  {qr.label_en}
                </p>
                {qr.accountDetails && (
                  <p className="truncate text-xs text-gray-500">
                    {qr.accountDetails}
                  </p>
                )}
                {qr.imageUrl && (
                  <a
                    href={qr.imageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download
                    className="mt-1 inline-block text-xs font-medium text-emerald-700 hover:underline"
                  >
                    {t("saveQr")}
                  </a>
                )}
              </div>
            </label>
          );
        })}
      </div>

      <p className="rounded-lg bg-gray-50 p-3 text-xs leading-relaxed text-gray-600">
        {t("qrInstructions")}
      </p>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">
          {t("transactionIdLabel")}
        </label>
        <input
          value={transactionId}
          onChange={(event) => setTransactionId(event.target.value)}
          maxLength={64}
          placeholder={t("transactionIdPlaceholder")}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">
          {t("screenshotLabel")}
        </label>
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 bg-gray-50 px-3 py-4 text-sm text-gray-600 hover:bg-gray-100">
          <Upload className="h-4 w-4" />
          {file ? file.name : t("upload")}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
        </label>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
      >
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        {submitting
          ? preparing
            ? t("uploading")
            : t("submitting")
          : t("submitButton")}
      </button>

      <p className="flex items-center justify-center gap-1.5 text-xs text-gray-500">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
        {t("paymentSubmitted")}
      </p>
    </form>
  );
}
