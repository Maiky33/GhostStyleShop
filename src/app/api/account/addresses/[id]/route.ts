import { jsonError, jsonSuccess } from "@/lib/api-response";
import { AuthError, getRequiredSession } from "@/lib/auth";
import { addressInputSchema } from "@/lib/validations/account";
import { zodFieldErrors } from "@/lib/validations/auth";
import {
  deleteAccountAddress,
  updateAccountAddress,
} from "@/services/account.service";

type AddressParams = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: AddressParams) {
  const { id } = await params;
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("El cuerpo de la petición no es válido", 400);
  }

  const parsed = addressInputSchema.safeParse(body);

  if (!parsed.success) {
    const errors = zodFieldErrors(parsed.error);
    const firstError = Object.values(errors)[0]?.[0];
    return jsonError(firstError ?? "Revisa la dirección", 400, errors);
  }

  try {
    const session = await getRequiredSession();
    const address = await updateAccountAddress(session.sub, id, parsed.data);

    if (!address) {
      return jsonError("La dirección no existe", 404);
    }

    return jsonSuccess({ address });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Update address failed", error);
    return jsonError("No se pudo actualizar la dirección", 500);
  }
}

export async function DELETE(_request: Request, { params }: AddressParams) {
  const { id } = await params;

  try {
    const session = await getRequiredSession();
    const result = await deleteAccountAddress(session.sub, id);

    if (result.status === "not_found") {
      return jsonError("La dirección no existe", 404);
    }

    return jsonSuccess({ deleted: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Delete address failed", error);
    return jsonError("No se pudo eliminar la dirección", 500);
  }
}
