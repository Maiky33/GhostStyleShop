import { jsonError, jsonSuccess } from "@/lib/api-response";
import { AuthError, getRequiredSession } from "@/lib/auth";
import { addressInputSchema } from "@/lib/validations/account";
import { zodFieldErrors } from "@/lib/validations/auth";
import {
  createAccountAddress,
  listAccountAddresses,
} from "@/services/account.service";

export async function GET() {
  try {
    const session = await getRequiredSession();
    const addresses = await listAccountAddresses(session.sub);
    return jsonSuccess({ addresses });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("List addresses failed", error);
    return jsonError("No se pudieron cargar las direcciones", 500);
  }
}

export async function POST(request: Request) {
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
    const address = await createAccountAddress(session.sub, parsed.data);
    return jsonSuccess({ address }, 201);
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Create address failed", error);
    return jsonError("No se pudo guardar la dirección", 500);
  }
}
