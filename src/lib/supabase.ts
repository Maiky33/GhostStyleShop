import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const PRODUCT_IMAGES_BUCKET = "product-images";

function normalizeSupabaseUrl(value: string | undefined) {
  if (!value) {
    return null;
  }

  const trimmed = value.trim().replace(/^["']|["']$/g, "");

  try {
    const parsed = new URL(trimmed);
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return trimmed.replace(/\/$/, "") || null;
  }
}

export function getSupabaseUrl() {
  const fromEnv = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);

  if (fromEnv) {
    return fromEnv;
  }

  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    return null;
  }

  try {
    const parsed = new URL(databaseUrl);
    const username = decodeURIComponent(parsed.username);
    const fromUser = username.match(/^postgres\.([a-z0-9]+)$/i);

    if (fromUser) {
      return `https://${fromUser[1]}.supabase.co`;
    }

    const fromHost = parsed.hostname.match(/^db\.([a-z0-9]+)\.supabase\.co$/i);

    if (fromHost) {
      return `https://${fromHost[1]}.supabase.co`;
    }
  } catch {
    return null;
  }

  return null;
}

export function getSupabaseSecretKey() {
  const key =
    process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

  return key?.trim().replace(/^["']|["']$/g, "") || undefined;
}

export function getSupabaseServiceClient(): SupabaseClient {
  const url = getSupabaseUrl();
  const key = getSupabaseSecretKey();

  if (!url || !key) {
    throw new Error(
      "Configura SUPABASE_SECRET_KEY (y NEXT_PUBLIC_SUPABASE_URL si hace falta) para subir imágenes",
    );
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
