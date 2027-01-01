import { AuthError } from "@/lib/auth";
import { couponDiscount, type CouponQuote } from "@/lib/coupon";
import { prisma } from "@/lib/prisma";

function normalizeCode(code: string) {
  return code.trim().toUpperCase();
}

export async function quoteCoupon(
  code: string,
  subtotal: number,
): Promise<CouponQuote> {
  const normalized = normalizeCode(code);

  if (!normalized) {
    throw new AuthError("Ingresa un código de cupón", 400);
  }

  const coupon = await prisma.coupon.findUnique({
    where: { code: normalized },
  });

  if (!coupon || !coupon.isActive) {
    throw new AuthError("El cupón no es válido", 404);
  }

  const now = new Date();

  if (coupon.startsAt && coupon.startsAt > now) {
    throw new AuthError("Este cupón todavía no está disponible", 409);
  }

  if (coupon.endsAt && coupon.endsAt < now) {
    throw new AuthError("Este cupón ya expiró", 409);
  }

  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit) {
    throw new AuthError("Este cupón ya no tiene usos disponibles", 409);
  }

  const minSubtotal = Number(coupon.minSubtotal);

  if (subtotal < minSubtotal) {
    throw new AuthError(
      `Este cupón aplica desde compras de ${new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0,
      }).format(minSubtotal)}`,
      409,
    );
  }

  const discount = couponDiscount({
    type: coupon.type,
    value: Number(coupon.value),
    subtotal,
  });

  if (discount <= 0) {
    throw new AuthError("Este cupón no aplica a tu pedido", 409);
  }

  return {
    code: coupon.code,
    discount,
    type: coupon.type,
    value: Number(coupon.value),
  };
}
