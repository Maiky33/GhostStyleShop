import { Prisma } from "@/generated/prisma/client";

import { FEATURED_PRODUCT_LIMIT } from "@/lib/catalog";
import { prisma } from "@/lib/prisma";
import { parseSpecifications } from "@/lib/specifications";
import { slugify } from "@/lib/slug";
import type { ProductInput } from "@/lib/validations/product";
import type {
  AdminCategory,
  AdminProduct,
  AdminProductList,
} from "@/types/admin";

export const ADMIN_PRODUCT_PAGE_SIZE = 8;

export class FeaturedLimitError extends Error {
  readonly status = 409;

  constructor() {
    super(
      `Ya hay ${FEATURED_PRODUCT_LIMIT} productos destacados. Quita el check de uno para destacar este.`,
    );
    this.name = "FeaturedLimitError";
  }
}

const productInclude = {
  category: true,
  images: {
    orderBy: [{ isMain: "desc" }, { displayOrder: "asc" }],
  },
} satisfies Prisma.ProductInclude;

type ProductWithRelations = Prisma.ProductGetPayload<{
  include: typeof productInclude;
}>;

function toAdminProduct(product: ProductWithRelations): AdminProduct {
  const mainImage =
    product.images.find((image) => image.isMain) ?? product.images[0] ?? null;

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description ?? "",
    price: Number(product.price),
    stock: product.stock,
    isActive: product.isActive,
    isFeatured: product.isFeatured,
    categoryId: product.categoryId,
    categoryName: product.category.name,
    department:
      product.department === "mujer" || product.department === "unisex"
        ? product.department
        : "hombre",
    imageUrl: mainImage?.imageUrl ?? null,
    images: product.images.map((image) => ({
      id: image.id,
      imageUrl: image.imageUrl,
      altText: image.altText,
      isMain: image.isMain,
    })),
    specifications: parseSpecifications(product.specifications),
    createdAt: product.createdAt.toISOString(),
  };
}

async function uniqueSlug(name: string, excludeId?: string) {
  const base = slugify(name);
  let slug = base;
  let suffix = 2;

  while (true) {
    const existing = await prisma.product.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (!existing || existing.id === excludeId) {
      return slug;
    }

    slug = `${base}-${suffix}`;
    suffix += 1;
  }
}

export async function listAdminCategories(): Promise<AdminCategory[]> {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return categories;
}

type ListAdminProductsInput = {
  q?: string;
  categoryId?: string;
  status?: "active" | "inactive" | "all";
  page?: number;
};

export async function listAdminProducts(
  input: ListAdminProductsInput = {},
): Promise<AdminProductList> {
  const page = Math.max(1, input.page ?? 1);
  const q = input.q?.trim() ?? "";
  const status = input.status ?? "all";

  const where: Prisma.ProductWhereInput = {};

  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }

  if (input.categoryId) {
    where.categoryId = input.categoryId;
  }

  if (status === "active") {
    where.isActive = true;
  } else if (status === "inactive") {
    where.isActive = false;
  }

  const [total, products, categories, featuredCount] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: productInclude,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * ADMIN_PRODUCT_PAGE_SIZE,
      take: ADMIN_PRODUCT_PAGE_SIZE,
    }),
    listAdminCategories(),
    prisma.product.count({ where: { isFeatured: true } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / ADMIN_PRODUCT_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const from = total === 0 ? 0 : (currentPage - 1) * ADMIN_PRODUCT_PAGE_SIZE + 1;
  const to = Math.min(currentPage * ADMIN_PRODUCT_PAGE_SIZE, total);

  return {
    products: products.map(toAdminProduct),
    categories,
    page: currentPage,
    pageSize: ADMIN_PRODUCT_PAGE_SIZE,
    total,
    totalPages,
    from,
    to,
    featuredCount,
  };
}

async function assertFeaturedSlot(excludeId?: string) {
  const featuredCount = await prisma.product.count({
    where: {
      isFeatured: true,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });

  if (featuredCount >= FEATURED_PRODUCT_LIMIT) {
    throw new FeaturedLimitError();
  }
}

async function syncProductImages(
  productId: string,
  imageUrl: string | null | undefined,
  galleryUrls: string[] | undefined,
  altText: string,
) {
  const urls = [
    imageUrl,
    ...(galleryUrls ?? []),
  ].flatMap((url) => {
    if (!url?.trim()) {
      return [];
    }

    return [url.trim()];
  });

  const uniqueUrls = [...new Set(urls)];

  await prisma.productImage.deleteMany({
    where: { productId },
  });

  if (uniqueUrls.length === 0) {
    return;
  }

  await prisma.productImage.createMany({
    data: uniqueUrls.map((url, index) => ({
      productId,
      imageUrl: url,
      altText,
      displayOrder: index + 1,
      isMain: index === 0,
    })),
  });
}

export async function createAdminProduct(input: ProductInput) {
  const slug = await uniqueSlug(input.name);
  const specifications = input.specifications.filter(
    (item) => item.key.trim() || item.value.trim(),
  );

  if (input.isFeatured) {
    await assertFeaturedSlot();
  }

  const product = await prisma.product.create({
    data: {
      name: input.name,
      slug,
      description: input.description,
      price: input.price,
      stock: input.stock,
      categoryId: input.categoryId,
      department: input.department,
      isActive: input.isActive,
      isFeatured: input.isFeatured,
      specifications,
    },
    include: productInclude,
  });

  await syncProductImages(
    product.id,
    input.imageUrl,
    input.galleryUrls,
    input.name,
  );

  const created = await prisma.product.findUniqueOrThrow({
    where: { id: product.id },
    include: productInclude,
  });

  return toAdminProduct(created);
}

export async function updateAdminProduct(id: string, input: ProductInput) {
  const existing = await prisma.product.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    return null;
  }

  if (input.isFeatured) {
    await assertFeaturedSlot(id);
  }

  const slug = await uniqueSlug(input.name, id);
  const specifications = input.specifications.filter(
    (item) => item.key.trim() || item.value.trim(),
  );

  await prisma.product.update({
    where: { id },
    data: {
      name: input.name,
      slug,
      description: input.description,
      price: input.price,
      stock: input.stock,
      categoryId: input.categoryId,
      department: input.department,
      isActive: input.isActive,
      isFeatured: input.isFeatured,
      specifications,
    },
  });

  await syncProductImages(id, input.imageUrl, input.galleryUrls, input.name);

  const updated = await prisma.product.findUniqueOrThrow({
    where: { id },
    include: productInclude,
  });

  return toAdminProduct(updated);
}

export async function deleteAdminProduct(id: string) {
  const existing = await prisma.product.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    return { status: "not_found" as const };
  }

  try {
    await prisma.product.delete({ where: { id } });
    return { status: "deleted" as const };
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String(error.code)
        : "";

    if (code === "P2003" || code === "P2014") {
      return { status: "in_use" as const };
    }

    throw error;
  }
}

export async function duplicateAdminProduct(id: string) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      images: {
        orderBy: { displayOrder: "asc" },
      },
    },
  });

  if (!product) {
    return null;
  }

  const name = `${product.name} (copia)`;
  const slug = await uniqueSlug(name);

  const copy = await prisma.product.create({
    data: {
      name,
      slug,
      description: product.description,
      price: product.price,
      stock: product.stock,
      categoryId: product.categoryId,
      department: product.department,
      isActive: product.isActive,
      specifications: product.specifications ?? [],
      images: {
        create: product.images.map((image) => ({
          imageUrl: image.imageUrl,
          altText: image.altText,
          displayOrder: image.displayOrder,
          isMain: image.isMain,
        })),
      },
    },
    include: productInclude,
  });

  return toAdminProduct(copy);
}
