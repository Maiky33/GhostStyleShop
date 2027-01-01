import { jsonError, jsonSuccess } from "@/lib/api-response";
import { AuthError, getRequiredAdmin } from "@/lib/auth";
import { couponInputSchema } from "@/lib/validations/admin";
import { zodFieldErrors } from "@/lib/validations/auth";
import {
  createAdminCoupon,
  listAdminCoupons,
} from "@/services/admin-coupon.service";

export async function GET(request: Request) {
  try {
    await getRequiredAdmin();

    const { searchParams } = new URL(request.url);
    const data = await listAdminCoupons({
      q: searchParams.get("q") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      page: Number(searchParams.get("page") ?? 1),
    });

    return jsonSuccess(data);
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("List admin coupons failed", error);
    return jsonError("No se pudieron cargar los cupones", 500);
  }
}

export async function POST(request: Request) {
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
    const coupon = await createAdminCoupon(parsed.data);
    return jsonSuccess({ coupon }, 201);
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Create admin coupon failed", error);
    return jsonError("No se pudo crear el cupón", 500);
  }
}
