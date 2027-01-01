import { jsonError, jsonSuccess } from "@/lib/api-response";
import { AuthError, getRequiredSession } from "@/lib/auth";
import { profileUpdateSchema } from "@/lib/validations/account";
import { zodFieldErrors } from "@/lib/validations/auth";
import { updateAccountProfile } from "@/services/account.service";

export async function PATCH(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("El cuerpo de la petición no es válido", 400);
  }

  const parsed = profileUpdateSchema.safeParse(body);

  if (!parsed.success) {
    const errors = zodFieldErrors(parsed.error);
    const firstError = Object.values(errors)[0]?.[0];
    return jsonError(firstError ?? "Revisa tus datos", 400, errors);
  }

  try {
    const session = await getRequiredSession();
    const user = await updateAccountProfile(session.sub, parsed.data);
    return jsonSuccess({ user });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Update profile failed", error);
    return jsonError("No se pudo actualizar el perfil", 500);
  }
}
