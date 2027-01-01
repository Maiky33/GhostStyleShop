import { Prisma } from "@/generated/prisma/client";

import { paginate } from "@/lib/admin-list";
import { AuthError } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { AdminUser, AdminUserList } from "@/types/admin";
import type { UserRole } from "@/types/auth";

function toAdminUser(
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
    isActive: boolean;
    emailVerified: boolean;
    lastLogin: Date | null;
    createdAt: Date;
    role: { name: string };
    _count: { orders: number };
  },
): AdminUser {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    role: user.role.name === "ADMIN" ? "ADMIN" : "USER",
    isActive: user.isActive,
    emailVerified: user.emailVerified,
    ordersCount: user._count.orders,
    lastLogin: user.lastLogin?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
  };
}

export async function listAdminUsers(input: {
  q?: string;
  role?: string;
  status?: string;
  page?: number;
}): Promise<AdminUserList> {
  const where: Prisma.UserWhereInput = {};
  const query = input.q?.trim();

  if (query) {
    where.OR = [
      { firstName: { contains: query, mode: "insensitive" } },
      { lastName: { contains: query, mode: "insensitive" } },
      { email: { contains: query, mode: "insensitive" } },
    ];
  }

  if (input.role === "ADMIN" || input.role === "USER") {
    where.role = { name: input.role };
  }

  if (input.status === "active") {
    where.isActive = true;
  } else if (input.status === "inactive") {
    where.isActive = false;
  }

  const total = await prisma.user.count({ where });
  const meta = paginate(total, input.page ?? 1);
  const users = await prisma.user.findMany({
    where,
    include: {
      role: { select: { name: true } },
      _count: { select: { orders: true } },
    },
    orderBy: { createdAt: "desc" },
    skip: meta.skip,
    take: meta.pageSize,
  });

  return {
    users: users.map(toAdminUser),
    page: meta.page,
    pageSize: meta.pageSize,
    total: meta.total,
    totalPages: meta.totalPages,
    from: meta.from,
    to: meta.to,
  };
}

async function countAdmins(excludeId?: string) {
  return prisma.user.count({
    where: {
      isActive: true,
      role: { name: "ADMIN" },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });
}

export async function patchAdminUser(
  actorId: string,
  userId: string,
  input: { isActive?: boolean; role?: UserRole },
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      role: { select: { name: true, id: true } },
      _count: { select: { orders: true } },
    },
  });

  if (!user) {
    throw new AuthError("El usuario no existe", 404);
  }

  const currentRole: UserRole = user.role.name === "ADMIN" ? "ADMIN" : "USER";
  const nextActive = input.isActive ?? user.isActive;
  const nextRole = input.role ?? currentRole;

  if (userId === actorId && nextActive === false) {
    throw new AuthError("No puedes desactivar tu propia cuenta", 409);
  }

  if (currentRole === "ADMIN" && (nextActive === false || nextRole === "USER")) {
    const remaining = await countAdmins(userId);

    if (remaining === 0) {
      throw new AuthError("Debe quedar al menos un administrador activo", 409);
    }
  }

  let roleId = user.role.id;

  if (nextRole !== currentRole) {
    const role = await prisma.role.findUnique({
      where: { name: nextRole },
      select: { id: true },
    });

    if (!role) {
      throw new AuthError("El rol no existe", 500);
    }

    roleId = role.id;
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      isActive: nextActive,
      roleId,
    },
    include: {
      role: { select: { name: true } },
      _count: { select: { orders: true } },
    },
  });

  return toAdminUser(updated);
}
