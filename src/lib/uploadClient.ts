"use client";

/**
 * Direct-to-Cloudinary upload using a server-signed request.
 * Files never pass through a Next.js route, so large images are fine.
 */
export interface UploadResult {
  secureUrl: string;
  publicId: string;
}

export async function uploadToCloudinary(
  file: File,
  folder:
    | "kalki-store/products"
    | "kalki-store/categories"
    | "kalki-store/promotions"
    | "kalki-store/payment"
    | "kalki-store/sales"
    | "kalki-store/developer"
): Promise<UploadResult> {
  const signatureResponse = await fetch("/api/admin/upload-signature", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ folder }),
  });

  if (!signatureResponse.ok) {
    const body = await signatureResponse.json().catch(() => ({}));
    throw new Error(body.error || "Could not authorise the upload");
  }

  const { cloudName, apiKey, timestamp, signature } =
    await signatureResponse.json();

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("signature", signature);
  form.append("folder", folder);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
    { method: "POST", body: form }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.error?.message || "Upload failed");
  }

  return { secureUrl: data.secure_url, publicId: data.public_id };
}
