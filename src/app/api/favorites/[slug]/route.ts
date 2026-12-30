import { jsonError, jsonSuccess } from "@/lib/api-response";
import { AuthError, getRequiredSession } from "@/lib/auth";
import { removeFavorite } from "@/services/favorite.service";

type FavoriteSlugParams = {
  params: Promise<{ slug: string }>;
};

export async function DELETE(_request: Request, { params }: FavoriteSlugParams) {
  const { slug } = await params;

  if (!slug) {
    return jsonError("El producto no es válido", 400);
  }

  try {
    const session = await getRequiredSession();
    const result = await removeFavorite(session.sub, slug);

    if ("error" in result) {
      return jsonError("El producto no existe", 404);
    }

    return jsonSuccess({ removed: true, slug: result.slug });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Remove favorite failed", error);
    return jsonError("No se pudo quitar el favorito", 500);
  }
}
