import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import {
  CATALOG_PRODUCTS,
  PRODUCT_TYPES,
  productDescription,
} from "../src/lib/catalog";
import { resolveMigrateDatabaseUrl } from "../src/lib/database-url";

const connectionString = resolveMigrateDatabaseUrl();
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  await prisma.role.upsert({
    where: { name: "ADMIN" },
    update: {},
    create: {
      name: "ADMIN",
      description: "Administrator with full access",
    },
  });

  await prisma.role.upsert({
    where: { name: "USER" },
    update: {},
    create: {
      name: "USER",
      description: "Standard customer account",
    },
  });

  const categories = new Map<string, string>();

  for (const type of PRODUCT_TYPES) {
    const category = await prisma.category.upsert({
      where: { name: type.label },
      update: {
        description: `Categoría ${type.label}`,
        isActive: true,
      },
      create: {
        name: type.label,
        description: `Categoría ${type.label}`,
      },
    });

    categories.set(type.slug, category.id);
  }

  for (const item of CATALOG_PRODUCTS) {
    const categoryId = categories.get(item.type);

    if (!categoryId) {
      continue;
    }

    const product = await prisma.product.upsert({
      where: { slug: item.id },
      update: {
        name: item.name,
        description: productDescription(item),
        price: item.price,
        stock: 40,
        isActive: true,
        categoryId,
      },
      create: {
        name: item.name,
        slug: item.id,
        description: productDescription(item),
        price: item.price,
        stock: 40,
        categoryId,
      },
    });

    await prisma.productImage.deleteMany({
      where: { productId: product.id },
    });

    await prisma.productImage.create({
      data: {
        productId: product.id,
        imageUrl: item.imageSrc,
        altText: item.imageAlt,
        displayOrder: 1,
        isMain: true,
      },
    });
  }

  console.log(
    `Seeded roles, ${PRODUCT_TYPES.length} categories and ${CATALOG_PRODUCTS.length} products`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
