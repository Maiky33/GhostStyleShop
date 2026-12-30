import { z } from "zod";

import { jsonError, jsonSuccess } from "@/lib/api-response";
import { AuthError, getRequiredSession } from "@/lib/auth";
import {
  clearFavorites,
  listFavoriteProducts,
  toggleFavorite,
} from "@/services/favorite.service";

const toggleSchema = z.object({
  slug: z.string().trim().min(1).max(200),
});

export async function GET() {
  try {
    const session = await getRequiredSession();
    const favorites = await listFavoriteProducts(session.sub);
    return jsonSuccess({ favorites });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("List favorites failed", error);
    return jsonError("No se pudieron cargar los favoritos", 500);
  }
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("El cuerpo de la petición no es válido", 400);
  }

  const parsed = toggleSchema.safeParse(body);

  if (!parsed.success) {
    return jsonError("El producto no es válido", 400);
  }

  try {
    const session = await getRequiredSession();
    const result = await toggleFavorite(session.sub, parsed.data.slug);

    if ("error" in result) {
      return jsonError("El producto no existe", 404);
    }

    return jsonSuccess(result);
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Toggle favorite failed", error);
    return jsonError("No se pudo actualizar el favorito", 500);
  }
}

export async function DELETE() {
  try {
    const session = await getRequiredSession();
    await clearFavorites(session.sub);
    return jsonSuccess({ cleared: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Clear favorites failed", error);
    return jsonError("No se pudieron vaciar los favoritos", 500);
  }
}
