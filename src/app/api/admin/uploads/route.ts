import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

import { jsonError, jsonSuccess } from "@/lib/api-response";
import { AuthError, getRequiredAdmin } from "@/lib/auth";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/pjpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

function extensionFromFile(file: File) {
  const fromType = ALLOWED_TYPES[file.type];

  if (fromType) {
    return fromType;
  }

  const nameExt = file.name.split(".").pop()?.toLowerCase();

  if (nameExt === "jpg" || nameExt === "jpeg") return "jpg";
  if (nameExt === "png" || nameExt === "webp" || nameExt === "gif") {
    return nameExt;
  }

  return null;
}

export async function POST(request: Request) {
  try {
    await getRequiredAdmin();
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    throw error;
  }

  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return jsonError("No se pudo leer el archivo", 400);
  }

  const file = formData.get("file");

  if (!(file instanceof File) || file.size === 0) {
    return jsonError("Selecciona una imagen", 400);
  }

  if (file.size > MAX_FILE_SIZE) {
    return jsonError("La imagen no puede superar 5 MB", 400);
  }

  const extension = extensionFromFile(file);

  if (!extension) {
    return jsonError("Usa una imagen JPG, PNG, WEBP o GIF", 400);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const fileName = `${randomUUID()}.${extension}`;
  const uploadDir = path.join(process.cwd(), "public", "uploads", "products");

  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, fileName), buffer);

  return jsonSuccess({
    url: `/uploads/products/${fileName}`,
  });
}
