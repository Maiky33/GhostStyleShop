import { jsonError, jsonSuccess } from "@/lib/api-response";
import { AuthError, getRequiredAdmin } from "@/lib/auth";
import {
  createProductImageUpload,
  saveProductImage,
} from "@/lib/product-image-storage";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const MAX_FILE_SIZE = 4 * 1024 * 1024;
const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/pjpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

function extensionFromNameOrType(fileName: string, contentType: string) {
  const fromType = ALLOWED_TYPES[contentType];

  if (fromType) {
    return fromType;
  }

  const nameExt = fileName.split(".").pop()?.toLowerCase();

  if (nameExt === "jpg" || nameExt === "jpeg") return "jpg";
  if (nameExt === "png" || nameExt === "webp" || nameExt === "gif") {
    return nameExt;
  }

  return null;
}

function extensionFromBlob(file: Blob) {
  const name = "name" in file && typeof file.name === "string" ? file.name : "";
  return extensionFromNameOrType(name, file.type);
}

export async function POST(request: Request) {
  try {
    await getRequiredAdmin();

    const contentType = request.headers.get("content-type") ?? "";

    if (contentType.includes("application/json")) {
      const body = (await request.json()) as {
        fileName?: string;
        contentType?: string;
        size?: number;
      };
      const fileName = body.fileName?.trim() ?? "";
      const type = body.contentType?.trim() ?? "";
      const size = Number(body.size ?? 0);

      if (!size || size <= 0) {
        return jsonError("Selecciona una imagen", 400);
      }

      if (size > MAX_FILE_SIZE) {
        return jsonError("La imagen no puede superar 4 MB", 400);
      }

      const extension = extensionFromNameOrType(fileName, type);

      if (!extension) {
        return jsonError("Usa una imagen JPG, PNG, WEBP o GIF", 400);
      }

      const signed = await createProductImageUpload(extension, type);

      if (!signed) {
        return jsonError(
          "Configura SUPABASE_SECRET_KEY en producción para guardar las imágenes",
          500,
        );
      }

      return jsonSuccess(signed);
    }

    let formData: FormData;

    try {
      formData = await request.formData();
    } catch {
      return jsonError("No se pudo leer el archivo", 400);
    }

    const file = formData.get("file");

    if (!(file instanceof Blob) || file.size === 0) {
      return jsonError("Selecciona una imagen", 400);
    }

    if (file.size > MAX_FILE_SIZE) {
      return jsonError("La imagen no puede superar 4 MB", 400);
    }

    const extension = extensionFromBlob(file);

    if (!extension) {
      return jsonError("Usa una imagen JPG, PNG, WEBP o GIF", 400);
    }

    const url = await saveProductImage(file, extension);
    return jsonSuccess({ url, publicUrl: url });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Upload product image failed", error);
    return jsonError(
      error instanceof Error ? error.message : "No se pudo subir la imagen",
      500,
    );
  }
}
