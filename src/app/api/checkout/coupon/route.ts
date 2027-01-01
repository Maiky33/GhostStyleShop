import { jsonError, jsonSuccess } from "@/lib/api-response";
import { AuthError, getRequiredSession } from "@/lib/auth";
import { checkoutCouponSchema } from "@/lib/validations/checkout";
import { zodFieldErrors } from "@/lib/validations/auth";
import { getCartSnapshot } from "@/services/cart.service";
import { quoteCoupon } from "@/services/coupon.service";

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("El cuerpo de la petición no es válido", 400);
  }

  const parsed = checkoutCouponSchema.safeParse(body);

  if (!parsed.success) {
    const errors = zodFieldErrors(parsed.error);
    const firstError = Object.values(errors)[0]?.[0];
    return jsonError(firstError ?? "Revisa el cupón", 400, errors);
  }

  try {
    const session = await getRequiredSession();
    const cart = await getCartSnapshot(session.sub);
    const coupon = await quoteCoupon(parsed.data.code, cart.subtotal);
    return jsonSuccess({ coupon });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Apply coupon failed", error);
    return jsonError("No se pudo aplicar el cupón", 500);
  }
}
