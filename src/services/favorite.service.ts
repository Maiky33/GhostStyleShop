import { formatCartPrice } from "@/lib/cart";
import { getProductById } from "@/lib/catalog";
import { prisma } from "@/lib/prisma";
import type { FavoriteProduct } from "@/lib/favorites";

function toFavoriteProduct(product: {
  slug: string;
  name: string;
  price: { toString(): string };
  images: Array<{ imageUrl: string; altText: string | null }>;
}): FavoriteProduct {
  const catalog = getProductById(product.slug);
  const image = product.images[0];

  return {
    slug: product.slug,
    name: product.name,
    color: catalog?.color ?? "",
    size: catalog?.sizes.includes("M") ? "M" : catalog?.sizes[0] ?? "",
    price: formatCartPrice(Number(product.price)),
    imageSrc: image?.imageUrl ?? catalog?.imageSrc ?? "",
    imageAlt: image?.altText ?? catalog?.imageAlt ?? product.name,
  };
}

export async function listFavoriteSlugs(userId: string) {
  const rows = await prisma.favorite.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      product: {
        select: { slug: true },
      },
    },
  });

  return rows.map((row) => row.product.slug);
}

export async function listFavoriteProducts(userId: string) {
  const rows = await prisma.favorite.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      product: {
        include: {
          images: {
            orderBy: { displayOrder: "asc" },
            take: 1,
          },
        },
      },
    },
  });

  return rows.map((row) => toFavoriteProduct(row.product));
}

export async function toggleFavorite(userId: string, slug: string) {
  const product = await prisma.product.findUnique({
    where: { slug },
    select: { id: true, slug: true },
  });

  if (!product) {
    return { error: "not_found" as const };
  }

  const existing = await prisma.favorite.findUnique({
    where: {
      userId_productId: {
        userId,
        productId: product.id,
      },
    },
  });

  if (existing) {
    await prisma.favorite.delete({
      where: {
        userId_productId: {
          userId,
          productId: product.id,
        },
      },
    });

    return { favorited: false, slug: product.slug };
  }

  await prisma.favorite.create({
    data: {
      userId,
      productId: product.id,
    },
  });

  return { favorited: true, slug: product.slug };
}

export async function removeFavorite(userId: string, slug: string) {
  const product = await prisma.product.findUnique({
    where: { slug },
    select: { id: true, slug: true },
  });

  if (!product) {
    return { error: "not_found" as const };
  }

  await prisma.favorite.deleteMany({
    where: {
      userId,
      productId: product.id,
    },
  });

  return { slug: product.slug };
}

export async function clearFavorites(userId: string) {
  await prisma.favorite.deleteMany({
    where: { userId },
  });
}
