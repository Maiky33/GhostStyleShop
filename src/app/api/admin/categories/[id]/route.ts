import { jsonError, jsonSuccess } from "@/lib/api-response";
import { AuthError, getRequiredAdmin } from "@/lib/auth";
import { categoryInputSchema } from "@/lib/validations/admin";
import { zodFieldErrors } from "@/lib/validations/auth";
import {
  deleteAdminCategory,
  updateAdminCategory,
} from "@/services/admin-category.service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("El cuerpo de la petición no es válido", 400);
  }

  const parsed = categoryInputSchema.safeParse(body);

  if (!parsed.success) {
    const errors = zodFieldErrors(parsed.error);
    const firstError = Object.values(errors)[0]?.[0];
    return jsonError(firstError ?? "Revisa los datos de la categoría", 400, errors);
  }

  try {
    await getRequiredAdmin();
    const { id } = await context.params;
    const category = await updateAdminCategory(id, parsed.data);
    return jsonSuccess({ category });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Update admin category failed", error);
    return jsonError("No se pudo actualizar la categoría", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    await getRequiredAdmin();
    const { id } = await context.params;
    await deleteAdminCategory(id);
    return jsonSuccess({ deleted: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Delete admin category failed", error);
    return jsonError("No se pudo eliminar la categoría", 500);
  }
}
