import { Prisma } from "@/generated/prisma/client";

import { paginate } from "@/lib/admin-list";
import { AuthError } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { CouponInput } from "@/lib/validations/admin";
import type { AdminCoupon, AdminCouponList } from "@/types/admin";

function toCoupon(coupon: {
  id: string;
  code: string;
  description: string | null;
  type: "PERCENT" | "FIXED";
  value: Prisma.Decimal;
  minSubtotal: Prisma.Decimal;
  isActive: boolean;
  usageLimit: number | null;
  usedCount: number;
  createdAt: Date;
}): AdminCoupon {
  return {
    id: coupon.id,
    code: coupon.code,
    description: coupon.description,
    type: coupon.type,
    value: Number(coupon.value),
    minSubtotal: Number(coupon.minSubtotal),
    isActive: coupon.isActive,
    usageLimit: coupon.usageLimit,
    usedCount: coupon.usedCount,
    createdAt: coupon.createdAt.toISOString(),
  };
}

function normalizeCode(code: string) {
  return code.trim().toUpperCase();
}

function isUniqueError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function listAdminCoupons(input: {
  q?: string;
  status?: string;
  page?: number;
}): Promise<AdminCouponList> {
  const where: Prisma.CouponWhereInput = {};
  const query = input.q?.trim();

  if (query) {
    where.OR = [
      { code: { contains: query, mode: "insensitive" } },
      { description: { contains: query, mode: "insensitive" } },
    ];
  }

  if (input.status === "active") {
    where.isActive = true;
  } else if (input.status === "inactive") {
    where.isActive = false;
  }

  const total = await prisma.coupon.count({ where });
  const meta = paginate(total, input.page ?? 1);
  const coupons = await prisma.coupon.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: meta.skip,
    take: meta.pageSize,
  });

  return {
    coupons: coupons.map(toCoupon),
    page: meta.page,
    pageSize: meta.pageSize,
    total: meta.total,
    totalPages: meta.totalPages,
    from: meta.from,
    to: meta.to,
  };
}

export async function createAdminCoupon(input: CouponInput) {
  try {
    const coupon = await prisma.coupon.create({
      data: {
        code: normalizeCode(input.code),
        description: input.description?.trim() ? input.description.trim() : null,
        type: input.type,
        value: input.value,
        minSubtotal: input.minSubtotal,
        isActive: input.isActive ?? true,
        usageLimit: input.usageLimit ?? null,
      },
    });

    return toCoupon(coupon);
  } catch (error) {
    if (isUniqueError(error)) {
      throw new AuthError("Ya existe un cupón con ese código", 409);
    }

    throw error;
  }
}

export async function updateAdminCoupon(id: string, input: CouponInput) {
  const existing = await prisma.coupon.findUnique({ where: { id } });

  if (!existing) {
    throw new AuthError("El cupón no existe", 404);
  }

  try {
    const coupon = await prisma.coupon.update({
      where: { id },
      data: {
        code: normalizeCode(input.code),
        description: input.description?.trim() ? input.description.trim() : null,
        type: input.type,
        value: input.value,
        minSubtotal: input.minSubtotal,
        isActive: input.isActive ?? existing.isActive,
        usageLimit: input.usageLimit ?? null,
      },
    });

    return toCoupon(coupon);
  } catch (error) {
    if (isUniqueError(error)) {
      throw new AuthError("Ya existe un cupón con ese código", 409);
    }

    throw error;
  }
}

export async function deleteAdminCoupon(id: string) {
  const existing = await prisma.coupon.findUnique({ where: { id } });

  if (!existing) {
    throw new AuthError("El cupón no existe", 404);
  }

  await prisma.coupon.delete({ where: { id } });
}
