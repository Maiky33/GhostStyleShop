import { AuthError } from "@/lib/auth";
import {
  CART_SHIPPING_COST,
  cartItemCount,
  cartSubtotal,
  normalizeCartColor,
  normalizeCartSize,
} from "@/lib/cart";
import { PLACEHOLDER_IMAGE } from "@/lib/site-images";
import { parseSpecifications } from "@/lib/specifications";
import { prisma } from "@/lib/prisma";
import type { AddCartItemInput } from "@/lib/validations/cart";
import type { CartLine, CartSnapshot } from "@/types/cart";

const cartItemInclude = {
  product: {
    include: {
      images: {
        orderBy: [{ isMain: "desc" as const }, { displayOrder: "asc" as const }],
      },
      category: true,
    },
  },
};

function specValue(specs: Array<{ key: string; value: string }>, key: string) {
  return specs.find((item) => item.key.toLowerCase() === key)?.value;
}

function defaultSize(specs: Array<{ key: string; value: string }>, categoryName: string) {
  const category = categoryName.trim().toLowerCase();

  if (category.includes("gorra") || category.includes("accesor")) {
    return "Única";
  }

  const raw = specValue(specs, "tallas") ?? specValue(specs, "talla") ?? "";
  const sizes = raw
    .split(/[,/|]/)
    .map((item) => item.trim().toUpperCase())
    .filter(Boolean);

  if (sizes.includes("M")) {
    return "M";
  }

  return sizes[0] ?? "M";
}

function defaultColor(specs: Array<{ key: string; value: string }>) {
  const raw = specValue(specs, "color")?.split(",")[0]?.trim();
  return raw || "Negro";
}

function toCartLine(item: {
  id: string;
  quantity: number;
  size: string;
  color: string;
  product: {
    id: string;
    slug: string;
    name: string;
    price: { toString(): string };
    images: Array<{ imageUrl: string; altText: string | null; isMain: boolean }>;
  };
}): CartLine {
  const mainImage =
    item.product.images.find((image) => image.isMain) ?? item.product.images[0];

  return {
    id: item.id,
    productId: item.product.id,
    slug: item.product.slug,
    name: item.product.name,
    color: item.color,
    size: item.size,
    unitPrice: Number(item.product.price),
    quantity: item.quantity,
    imageSrc: mainImage?.imageUrl || PLACEHOLDER_IMAGE,
    imageAlt: mainImage?.altText || item.product.name,
  };
}

function toSnapshot(items: CartLine[]): CartSnapshot {
  const subtotal = cartSubtotal(items);
  const shipping = items.length > 0 ? CART_SHIPPING_COST : 0;

  return {
    items,
    count: cartItemCount(items),
    subtotal,
    shipping,
    total: subtotal + shipping,
  };
}

async function getOrCreateCart(userId: string) {
  const existing = await prisma.cart.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (existing) {
    return existing;
  }

  return prisma.cart.create({
    data: { userId },
    select: { id: true },
  });
}

export async function getCartSnapshot(userId: string): Promise<CartSnapshot> {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: {
      items: {
        include: cartItemInclude,
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!cart) {
    return toSnapshot([]);
  }

  return toSnapshot(cart.items.map(toCartLine));
}

export async function addCartItem(userId: string, input: AddCartItemInput) {
  const product = await prisma.product.findFirst({
    where: { slug: input.slug, isActive: true },
    include: {
      category: true,
    },
  });

  if (!product) {
    throw new AuthError("El producto no existe", 404);
  }

  if (product.stock < 1) {
    throw new AuthError("Este producto no tiene stock", 409);
  }

  const specs = parseSpecifications(product.specifications);
  const hasVariant = Boolean(input.size?.trim() || input.color?.trim());
  const size =
    normalizeCartSize(input.size) ||
    normalizeCartSize(defaultSize(specs, product.category.name));
  const color =
    normalizeCartColor(input.color) ||
    normalizeCartColor(defaultColor(specs)) ||
    "Negro";
  const quantity = input.quantity ?? 1;

  const cart = await getOrCreateCart(userId);

  const productLines = await prisma.cartItem.findMany({
    where: {
      cartId: cart.id,
      productId: product.id,
    },
    orderBy: { createdAt: "asc" },
  });

  const matchingLines = hasVariant
    ? productLines.filter(
        (item) =>
          normalizeCartSize(item.size) === size &&
          normalizeCartColor(item.color) === color,
      )
    : productLines.slice(0, 1);

  const existing = matchingLines[0];
  const duplicateIds = matchingLines.slice(1).map((item) => item.id);
  const mergedQuantity =
    matchingLines.reduce((total, item) => total + item.quantity, 0) + quantity;

  if (mergedQuantity > product.stock) {
    throw new AuthError("No hay suficiente stock para esa cantidad", 409);
  }

  if (existing) {
    await prisma.cartItem.update({
      where: { id: existing.id },
      data: {
        quantity: mergedQuantity,
        size: hasVariant ? size : existing.size,
        color: hasVariant ? color : existing.color,
      },
    });

    if (duplicateIds.length > 0) {
      await prisma.cartItem.deleteMany({
        where: { id: { in: duplicateIds } },
      });
    }
  } else {
    await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        productId: product.id,
        quantity,
        size,
        color,
      },
    });
  }

  return getCartSnapshot(userId);
}

export async function updateCartItemQuantity(
  userId: string,
  itemId: string,
  quantity: number,
) {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!cart) {
    throw new AuthError("El carrito está vacío", 404);
  }

  const item = await prisma.cartItem.findFirst({
    where: { id: itemId, cartId: cart.id },
    include: { product: { select: { stock: true } } },
  });

  if (!item) {
    throw new AuthError("El producto no está en el carrito", 404);
  }

  if (quantity > item.product.stock) {
    throw new AuthError("No hay suficiente stock para esa cantidad", 409);
  }

  await prisma.cartItem.update({
    where: { id: item.id },
    data: { quantity },
  });

  return getCartSnapshot(userId);
}

export async function removeCartItem(userId: string, itemId: string) {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!cart) {
    throw new AuthError("El carrito está vacío", 404);
  }

  const item = await prisma.cartItem.findFirst({
    where: { id: itemId, cartId: cart.id },
    select: { id: true },
  });

  if (!item) {
    throw new AuthError("El producto no está en el carrito", 404);
  }

  await prisma.cartItem.delete({ where: { id: item.id } });
  return getCartSnapshot(userId);
}
