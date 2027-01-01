import { jsonError, jsonSuccess } from "@/lib/api-response";
import { AuthError, getRequiredAdmin } from "@/lib/auth";
import { adminUserPatchSchema } from "@/lib/validations/admin";
import { zodFieldErrors } from "@/lib/validations/auth";
import { patchAdminUser } from "@/services/admin-user.service";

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

  const parsed = adminUserPatchSchema.safeParse(body);

  if (!parsed.success) {
    const errors = zodFieldErrors(parsed.error);
    const firstError = Object.values(errors)[0]?.[0];
    return jsonError(firstError ?? "Revisa los datos del usuario", 400, errors);
  }

  try {
    const session = await getRequiredAdmin();
    const { id } = await context.params;
    const user = await patchAdminUser(session.sub, id, parsed.data);
    return jsonSuccess({ user });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Patch admin user failed", error);
    return jsonError("No se pudo actualizar el usuario", 500);
  }
}
