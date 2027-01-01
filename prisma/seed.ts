import "dotenv/config";

import bcrypt from "bcrypt";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { PRODUCT_TYPES, productDescription } from "../src/lib/catalog";
import { CATALOG_PRODUCTS } from "../src/lib/catalog-seed-data";
import { resolveMigrateDatabaseUrl } from "../src/lib/database-url";

const connectionString = resolveMigrateDatabaseUrl();
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  const adminRole = await prisma.role.upsert({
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
  const adminEmail = (process.env.ADMIN_EMAIL ?? "admin@ghoststyle.com")
    .trim()
    .toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? "Admin1234";

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      roleId: adminRole.id,
      isActive: true,
    },
    create: {
      firstName: "Administrador",
      lastName: "Ghost Style",
      email: adminEmail,
      password: await bcrypt.hash(adminPassword, 12),
      roleId: adminRole.id,
      emailVerified: true,
      cart: {
        create: {},
      },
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

  const keepSlugs = CATALOG_PRODUCTS.map((item) => item.id);

  await prisma.productImage.deleteMany();
  await prisma.favorite.deleteMany({
    where: {
      product: {
        slug: { notIn: keepSlugs },
      },
    },
  });
  await prisma.cartItem.deleteMany({
    where: {
      product: {
        slug: { notIn: keepSlugs },
      },
    },
  });
  await prisma.product.deleteMany({
    where: {
      slug: { notIn: keepSlugs },
    },
  });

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
        stock: 20,
        isActive: true,
        categoryId,
        department: item.department,
        specifications: [
          { key: "Material", value: item.material },
          { key: "Tallas", value: item.sizes.join(", ") },
          { key: "Color", value: item.color },
        ],
      },
      create: {
        name: item.name,
        slug: item.id,
        description: productDescription(item),
        price: item.price,
        stock: 20,
        categoryId,
        department: item.department,
        specifications: [
          { key: "Material", value: item.material },
          { key: "Tallas", value: item.sizes.join(", ") },
          { key: "Color", value: item.color },
        ],
      },
    });

    await prisma.productImage.deleteMany({
      where: { productId: product.id },
    });
  }

  await prisma.coupon.upsert({
    where: { code: "GHOSTFIRST" },
    update: {
      description: "20% de descuento en compras desde $100.000",
      type: "PERCENT",
      value: 20,
      minSubtotal: 100000,
      isActive: true,
    },
    create: {
      code: "GHOSTFIRST",
      description: "20% de descuento en compras desde $100.000",
      type: "PERCENT",
      value: 20,
      minSubtotal: 100000,
      isActive: true,
    },
  });

  console.log(
    `Seeded roles, admin ${adminEmail}, ${PRODUCT_TYPES.length} categories, ${CATALOG_PRODUCTS.length} products and coupon GHOSTFIRST`,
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
