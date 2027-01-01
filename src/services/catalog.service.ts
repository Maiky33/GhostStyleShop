import {
  PRODUCT_SIZES,
  PRODUCT_TYPES,
  isProductColor,
  isProductSize,
  isProductType,
  toCategorySlug,
  type CatalogProduct,
  type ProductColor,
  type ProductSize,
  type ProductType,
  type StoreCategory,
} from "@/lib/catalog";
import { prisma } from "@/lib/prisma";
import { parseSpecifications } from "@/lib/specifications";
import { PLACEHOLDER_IMAGE } from "@/lib/site-images";

const NEW_PRODUCT_MS = 1000 * 60 * 60 * 24 * 30;

const productInclude = {
  category: true,
  images: {
    orderBy: [{ isMain: "desc" as const }, { displayOrder: "asc" as const }],
  },
};

function categoryToType(name: string): ProductType {
  const normalized = name.trim().toLowerCase();
  const match = PRODUCT_TYPES.find(
    (item) => item.label.toLowerCase() === normalized || item.slug === normalized,
  );

  return match?.slug ?? "accesorios";
}

function specValue(specs: Array<{ key: string; value: string }>, key: string) {
  return specs.find((item) => item.key.toLowerCase() === key)?.value;
}

function parseSizes(raw?: string): ProductSize[] {
  if (!raw) {
    return [...PRODUCT_SIZES];
  }

  const sizes = raw
    .split(/[,/|]/)
    .map((item) => item.trim().toUpperCase())
    .filter(isProductSize);

  return sizes.length > 0 ? sizes : [...PRODUCT_SIZES];
}

function parseColor(raw?: string): ProductColor {
  const first = raw?.split(",")[0]?.trim();

  if (first && isProductColor(first)) {
    return first;
  }

  return "Negro";
}

function toDepartment(value: string): CatalogProduct["department"] {
  if (value === "hombre" || value === "mujer") {
    return value;
  }

  return "unisex";
}

function toCatalogProduct(product: {
  slug: string;
  name: string;
  description: string | null;
  department: string;
  price: { toString(): string };
  stock: number;
  specifications: unknown;
  createdAt: Date;
  category: { name: string };
  images: Array<{ imageUrl: string; altText: string | null; isMain: boolean }>;
}): CatalogProduct {
  const specs = parseSpecifications(product.specifications);
  const type = categoryToType(product.category.name);
  const mainImage =
    product.images.find((image) => image.isMain) ?? product.images[0];
  const imageSrc = mainImage?.imageUrl || PLACEHOLDER_IMAGE;
  const images = product.images.map((image) => image.imageUrl).filter(Boolean);

  return {
    id: product.slug,
    name: product.name,
    description: product.description ?? "",
    department: toDepartment(product.department),
    type: isProductType(type) ? type : "accesorios",
    categorySlug: toCategorySlug(product.category.name),
    categoryName: product.category.name,
    color: parseColor(specValue(specs, "color")),
    material: specValue(specs, "material") ?? "",
    price: Number(product.price),
    sizes: parseSizes(specValue(specs, "tallas") ?? specValue(specs, "talla")),
    imageSrc,
    imageAlt: mainImage?.altText || product.name,
    images,
    isNew: Date.now() - product.createdAt.getTime() < NEW_PRODUCT_MS,
    sold: product.stock,
    createdAt: product.createdAt.toISOString(),
  };
}

export async function listStoreCategories(): Promise<StoreCategory[]> {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { name: true },
  });

  return categories.map((category) => ({
    name: category.name,
    slug: toCategorySlug(category.name),
  }));
}

export async function listStoreProducts(): Promise<CatalogProduct[]> {
  const products = await prisma.product.findMany({
    where: { isActive: true },
    include: productInclude,
    orderBy: { createdAt: "desc" },
  });

  return products.map(toCatalogProduct);
}

export async function listFeaturedStoreProducts(limit = 4): Promise<CatalogProduct[]> {
  const products = await prisma.product.findMany({
    where: { isActive: true, isFeatured: true },
    include: productInclude,
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return products.map(toCatalogProduct);
}

export async function getStoreProductBySlug(slug: string): Promise<CatalogProduct | null> {
  const product = await prisma.product.findFirst({
    where: {
      slug,
      isActive: true,
    },
    include: productInclude,
  });

  if (!product) {
    return null;
  }

  return toCatalogProduct(product);
}
