import { jsonError, jsonSuccess } from "@/lib/api-response";
import { AuthError, getRequiredSession } from "@/lib/auth";
import { checkoutSchema } from "@/lib/validations/checkout";
import { zodFieldErrors } from "@/lib/validations/auth";
import { placeOrder } from "@/services/checkout.service";

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("El cuerpo de la petición no es válido", 400);
  }

  const parsed = checkoutSchema.safeParse(body);

  if (!parsed.success) {
    const errors = zodFieldErrors(parsed.error);
    const firstError = Object.values(errors)[0]?.[0];
    return jsonError(firstError ?? "Revisa los datos del envío", 400, errors);
  }

  try {
    const session = await getRequiredSession();
    const result = await placeOrder(
      { id: session.sub, email: session.email },
      parsed.data,
    );
    return jsonSuccess(result, 201);
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Checkout failed", error);
    return jsonError("No se pudo completar el pedido", 500);
  }
}
