import { NextResponse } from "next/server";
import { requireAdmin, isSameOriginRequest } from "@/lib/auth";
import { jsonError, withErrorHandling } from "@/lib/http";
import { getCloudinary } from "@/lib/cloudinary";

const ALLOWED_FOLDERS = new Set([
  "kalki-store/products",
  "kalki-store/categories",
  "kalki-store/promotions",
  "kalki-store/payment",
  "kalki-store/sales",
  "kalki-store/developer",
]);

export const POST = withErrorHandling(
  "admin.upload.signature",
  async (request: Request) => {
    const admin = await requireAdmin();
    if (!admin) return jsonError(401, "Unauthorized", "UNAUTHORIZED");
    if (!(await isSameOriginRequest())) {
      return jsonError(403, "Cross-origin request rejected", "CSRF");
    }

    let folder = "kalki-store/products";
    try {
      const body = (await request.json()) as { folder?: string };
      if (body.folder) folder = body.folder;
    } catch {
      // default folder
    }

    if (!ALLOWED_FOLDERS.has(folder)) {
      return jsonError(400, "Invalid upload folder", "INVALID_FOLDER");
    }

    const cloudinary = getCloudinary();
    const timestamp = Math.round(Date.now() / 1000);
    const paramsToSign = { timestamp, folder };

    const signature = cloudinary.utils.api_sign_request(
      paramsToSign,
      process.env.CLOUDINARY_API_SECRET as string
    );

    return NextResponse.json({
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.CLOUDINARY_API_KEY,
      timestamp,
      signature,
      folder,
    });
  }
);
