import { jsonError, jsonSuccess } from "@/lib/api-response";
import { AuthError, getRequiredAdmin } from "@/lib/auth";
import { couponInputSchema } from "@/lib/validations/admin";
import { zodFieldErrors } from "@/lib/validations/auth";
import {
  deleteAdminCoupon,
  updateAdminCoupon,
} from "@/services/admin-coupon.service";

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

  const parsed = couponInputSchema.safeParse(body);

  if (!parsed.success) {
    const errors = zodFieldErrors(parsed.error);
    const firstError = Object.values(errors)[0]?.[0];
    return jsonError(firstError ?? "Revisa los datos del cupón", 400, errors);
  }

  try {
    await getRequiredAdmin();
    const { id } = await context.params;
    const coupon = await updateAdminCoupon(id, parsed.data);
    return jsonSuccess({ coupon });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Update admin coupon failed", error);
    return jsonError("No se pudo actualizar el cupón", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    await getRequiredAdmin();
    const { id } = await context.params;
    await deleteAdminCoupon(id);
    return jsonSuccess({ deleted: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Delete admin coupon failed", error);
    return jsonError("No se pudo eliminar el cupón", 500);
  }
}
