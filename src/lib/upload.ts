import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export function getUploadDir(): string {
  const configured = process.env.UPLOAD_STORAGE_DIR || "./storage/uploads";
  return path.resolve(process.cwd(), configured);
}

function detectImageExtension(buffer: Buffer): "png" | "jpg" | "webp" | null {
  if (buffer.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "png";
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "jpg";
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

export async function saveUploadedProductImage(file: File): Promise<{
  filename: string;
  url: string;
  sizeBytes: number;
  mimeType: string;
}> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error("Only PNG, JPEG, and WEBP image files are permitted.");
  }
  if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
    throw new Error("Image file size must be between 1 byte and 5 MB.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const detectedExt = detectImageExtension(buffer);
  if (!detectedExt) {
    throw new Error("Invalid image file signature. File content does not match PNG, JPEG, or WEBP.");
  }

  const filename = `${crypto.randomUUID()}.${detectedExt}`;
  const mimeType =
    detectedExt === "png" ? "image/png" : detectedExt === "jpg" ? "image/jpeg" : "image/webp";

  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    const blob = await put(`products/${filename}`, buffer, {
      access: "public",
      contentType: mimeType,
      addRandomSuffix: false,
    });
    return {
      filename,
      url: blob.url,
      sizeBytes: buffer.length,
      mimeType,
    };
  }

  const uploadDir = getUploadDir();
  await fs.mkdir(uploadDir, { recursive: true });
  const targetPath = path.join(uploadDir, filename);
  await fs.writeFile(targetPath, buffer);

  return {
    filename,
    url: `/api/files/${filename}`,
    sizeBytes: buffer.length,
    mimeType,
  };
}

export function sanitizeStoredFilename(filename: string): string | null {
  if (!/^[a-zA-Z0-9-]+\.(png|jpg|webp)$/.test(filename)) {
    return null;
  }
  return filename;
}
