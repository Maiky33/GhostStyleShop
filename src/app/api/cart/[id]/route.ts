import { jsonError, jsonSuccess } from "@/lib/api-response";
import { AuthError, getRequiredSession } from "@/lib/auth";
import { updateCartItemSchema } from "@/lib/validations/cart";
import { zodFieldErrors } from "@/lib/validations/auth";
import { removeCartItem, updateCartItemQuantity } from "@/services/cart.service";

type CartItemParams = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: CartItemParams) {
  const { id } = await params;
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("El cuerpo de la petición no es válido", 400);
  }

  const parsed = updateCartItemSchema.safeParse(body);

  if (!parsed.success) {
    const errors = zodFieldErrors(parsed.error);
    const firstError = Object.values(errors)[0]?.[0];
    return jsonError(firstError ?? "Revisa la cantidad", 400, errors);
  }

  try {
    const session = await getRequiredSession();
    const cart = await updateCartItemQuantity(session.sub, id, parsed.data.quantity);
    return jsonSuccess({ cart });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Update cart item failed", error);
    return jsonError("No se pudo actualizar el carrito", 500);
  }
}

export async function DELETE(_request: Request, { params }: CartItemParams) {
  const { id } = await params;

  try {
    const session = await getRequiredSession();
    const cart = await removeCartItem(session.sub, id);
    return jsonSuccess({ cart });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Remove cart item failed", error);
    return jsonError("No se pudo quitar el producto", 500);
  }
}
