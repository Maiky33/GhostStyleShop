import { randomUUID } from "node:crypto";

import {
  getSupabaseSecretKey,
  getSupabaseServiceClient,
  PRODUCT_IMAGES_BUCKET,
} from "@/lib/supabase";

const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

async function ensureProductImagesBucket() {
  const supabase = getSupabaseServiceClient();
  const { data: buckets, error: listError } = await supabase.storage.listBuckets();

  if (listError) {
    throw new Error(listError.message);
  }

  if (buckets?.some((bucket) => bucket.name === PRODUCT_IMAGES_BUCKET)) {
    return;
  }

  const created = await supabase.storage.createBucket(PRODUCT_IMAGES_BUCKET, {
    public: true,
    fileSizeLimit: "5MB",
  });

  if (created.error && !/already exists/i.test(created.error.message)) {
    throw new Error(created.error.message);
  }
}

export async function createProductImageUpload(extension: string, contentType?: string) {
  if (!getSupabaseSecretKey()) {
    return null;
  }

  await ensureProductImagesBucket();

  const fileName = `${randomUUID()}.${extension}`;
  const supabase = getSupabaseServiceClient();
  const { data, error } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .createSignedUploadUrl(fileName);

  if (error || !data) {
    throw new Error(error?.message ?? "No se pudo crear la URL de subida");
  }

  const { data: publicData } = supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .getPublicUrl(fileName);

  return {
    path: data.path,
    token: data.token,
    signedUrl: data.signedUrl,
    publicUrl: publicData.publicUrl,
    contentType: CONTENT_TYPES[extension] ?? contentType ?? "application/octet-stream",
  };
}

export async function saveProductImage(file: Blob, extension: string) {
  const fileName = `${randomUUID()}.${extension}`;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const contentType =
    CONTENT_TYPES[extension] ?? (file.type || "application/octet-stream");

  if (getSupabaseSecretKey()) {
    await ensureProductImagesBucket();
    const supabase = getSupabaseServiceClient();
    const { error } = await supabase.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .upload(fileName, bytes, {
        contentType,
        upsert: false,
      });

    if (error) {
      throw new Error(error.message);
    }

    const { data } = supabase.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .getPublicUrl(fileName);

    return data.publicUrl;
  }

  if (process.env.VERCEL) {
    throw new Error(
      "Configura SUPABASE_SECRET_KEY en producción para guardar las imágenes",
    );
  }

  const { mkdir, writeFile } = await import("node:fs/promises");
  const path = await import("node:path");
  const uploadDir = path.join(process.cwd(), "public", "uploads", "products");
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, fileName), bytes);

  return `/uploads/products/${fileName}`;
}
