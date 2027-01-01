import { jsonError, jsonSuccess } from "@/lib/api-response";
import { AuthError, getRequiredAdmin } from "@/lib/auth";
import { adminOrderPatchSchema } from "@/lib/validations/order";
import { zodFieldErrors } from "@/lib/validations/auth";
import { patchAdminOrder } from "@/services/admin-order.service";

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

  const parsed = adminOrderPatchSchema.safeParse(body);

  if (!parsed.success) {
    const errors = zodFieldErrors(parsed.error);
    const firstError = Object.values(errors)[0]?.[0];
    return jsonError(firstError ?? "Revisa los datos del pedido", 400, errors);
  }

  try {
    await getRequiredAdmin();
    const { id } = await context.params;
    const order = await patchAdminOrder(id, parsed.data);
    return jsonSuccess({ order });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Patch admin order failed", error);
    return jsonError("No se pudo actualizar el pedido", 500);
  }
}
