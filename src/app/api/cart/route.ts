import { jsonError, jsonSuccess } from "@/lib/api-response";
import { AuthError, getRequiredSession } from "@/lib/auth";
import { addCartItemSchema } from "@/lib/validations/cart";
import { zodFieldErrors } from "@/lib/validations/auth";
import { addCartItem, getCartSnapshot } from "@/services/cart.service";

export async function GET() {
  try {
    const session = await getRequiredSession();
    const cart = await getCartSnapshot(session.sub);
    return jsonSuccess({ cart });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Get cart failed", error);
    return jsonError("No se pudo cargar el carrito", 500);
  }
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("El cuerpo de la petición no es válido", 400);
  }

  const parsed = addCartItemSchema.safeParse(body);

  if (!parsed.success) {
    const errors = zodFieldErrors(parsed.error);
    const firstError = Object.values(errors)[0]?.[0];
    return jsonError(firstError ?? "Revisa el producto", 400, errors);
  }

  try {
    const session = await getRequiredSession();
    const cart = await addCartItem(session.sub, parsed.data);
    return jsonSuccess({ cart });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Add to cart failed", error);
    return jsonError("No se pudo agregar al carrito", 500);
  }
}
