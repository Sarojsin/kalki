import { v2 as cloudinary } from "cloudinary";

let configured = false;

export function getCloudinary() {
  if (!configured) {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      throw new Error("Cloudinary environment variables are not configured");
    }

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
    configured = true;
  }
  return cloudinary;
}

/** Payment proofs are stored as authenticated assets, not public uploads. */
export function signedProofUrl(publicId: string): string {
  return getCloudinary().url(publicId, {
    type: "authenticated",
    sign_url: true,
    secure: true,
    resource_type: "image",
  });
}

const IMAGE_SIGNATURES: { mime: string; test: (buffer: Buffer) => boolean }[] = [
  {
    mime: "image/jpeg",
    test: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    mime: "image/png",
    test: (b) =>
      b.length > 8 &&
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47,
  },
  {
    mime: "image/webp",
    test: (b) =>
      b.length > 12 &&
      b.toString("ascii", 0, 4) === "RIFF" &&
      b.toString("ascii", 8, 12) === "WEBP",
  },
  {
    mime: "image/gif",
    test: (b) => b.length > 6 && b.toString("ascii", 0, 4) === "GIF8",
  },
];

export interface SniffedImage {
  mime: string;
  buffer: Buffer;
}

/**
 * Parses a data URL, enforces a byte limit and sniffs magic bytes so a
 * renamed .exe cannot masquerade as an image.
 */
export function decodeImageDataUrl(
  dataUrl: string,
  maxBytes: number
): SniffedImage | { error: string } {
  const match = /^data:(image\/[a-z+.-]+);base64,(.+)$/i.exec(dataUrl);
  if (!match) return { error: "Unsupported image format" };

  let buffer: Buffer;
  try {
    buffer = Buffer.from(match[2]!, "base64");
  } catch {
    return { error: "Invalid image data" };
  }

  if (buffer.length === 0) return { error: "Empty image" };
  if (buffer.length > maxBytes) {
    return { error: `Image must be smaller than ${Math.round(maxBytes / 1024 / 1024)} MB` };
  }

  const signature = IMAGE_SIGNATURES.find((entry) => entry.test(buffer));
  if (!signature) return { error: "File is not a valid image" };

  return { mime: signature.mime, buffer };
}
