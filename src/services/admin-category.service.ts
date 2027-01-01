import { Prisma } from "@/generated/prisma/client";

import { paginate } from "@/lib/admin-list";
import { AuthError } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { CategoryInput } from "@/lib/validations/admin";
import type { AdminCategoryList, AdminCategoryRecord } from "@/types/admin";

function toRecord(category: {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
  _count: { products: number };
}): AdminCategoryRecord {
  return {
    id: category.id,
    name: category.name,
    description: category.description,
    isActive: category.isActive,
    productCount: category._count.products,
    createdAt: category.createdAt.toISOString(),
  };
}

export async function listManageCategories(input: {
  q?: string;
  status?: string;
  page?: number;
}): Promise<AdminCategoryList> {
  const where: Prisma.CategoryWhereInput = {};
  const query = input.q?.trim();

  if (query) {
    where.name = { contains: query, mode: "insensitive" };
  }

  if (input.status === "active") {
    where.isActive = true;
  } else if (input.status === "inactive") {
    where.isActive = false;
  }

  const total = await prisma.category.count({ where });
  const meta = paginate(total, input.page ?? 1);
  const categories = await prisma.category.findMany({
    where,
    include: { _count: { select: { products: true } } },
    orderBy: { name: "asc" },
    skip: meta.skip,
    take: meta.pageSize,
  });

  return {
    categories: categories.map(toRecord),
    page: meta.page,
    pageSize: meta.pageSize,
    total: meta.total,
    totalPages: meta.totalPages,
    from: meta.from,
    to: meta.to,
  };
}

function isUniqueError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function createAdminCategory(input: CategoryInput) {
  try {
    const category = await prisma.category.create({
      data: {
        name: input.name,
        description: input.description?.trim() ? input.description.trim() : null,
        isActive: input.isActive ?? true,
      },
      include: { _count: { select: { products: true } } },
    });

    return toRecord(category);
  } catch (error) {
    if (isUniqueError(error)) {
      throw new AuthError("Ya existe una categoría con ese nombre", 409);
    }

    throw error;
  }
}

export async function updateAdminCategory(id: string, input: CategoryInput) {
  const existing = await prisma.category.findUnique({ where: { id } });

  if (!existing) {
    throw new AuthError("La categoría no existe", 404);
  }

  try {
    const category = await prisma.category.update({
      where: { id },
      data: {
        name: input.name,
        description: input.description?.trim() ? input.description.trim() : null,
        isActive: input.isActive ?? existing.isActive,
      },
      include: { _count: { select: { products: true } } },
    });

    return toRecord(category);
  } catch (error) {
    if (isUniqueError(error)) {
      throw new AuthError("Ya existe una categoría con ese nombre", 409);
    }

    throw error;
  }
}

export async function deleteAdminCategory(id: string) {
  const category = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });

  if (!category) {
    throw new AuthError("La categoría no existe", 404);
  }

  if (category._count.products > 0) {
    throw new AuthError(
      "No se puede eliminar porque tiene productos. Muévelos o desactívala.",
      409,
    );
  }

  await prisma.category.delete({ where: { id } });
}
