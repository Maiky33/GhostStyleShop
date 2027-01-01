import { Prisma } from "@/generated/prisma/client";

import { AuthError } from "@/lib/auth";
import { nextFulfillmentStatuses } from "@/lib/orders";
import { prisma } from "@/lib/prisma";
import { orderInclude, toOrderView } from "@/services/order.service";
import type { AdminOrderList } from "@/types/order";

export const ADMIN_ORDER_PAGE_SIZE = 10;

export async function listAdminOrders(input: {
  q?: string;
  fulfillment?: string;
  payment?: string;
  page?: number;
}): Promise<AdminOrderList> {
  const page = Math.max(1, input.page ?? 1);
  const query = input.q?.trim();
  const where: Prisma.OrderWhereInput = {};

  if (query) {
    where.OR = [
      { orderNumber: { contains: query, mode: "insensitive" } },
      { customerEmail: { contains: query, mode: "insensitive" } },
      { customerName: { contains: query, mode: "insensitive" } },
    ];
  }

  if (
    input.fulfillment === "PREPARING" ||
    input.fulfillment === "SHIPPED" ||
    input.fulfillment === "DELIVERED" ||
    input.fulfillment === "CANCELLED"
  ) {
    where.status = input.fulfillment;
  }

  if (
    input.payment === "PENDING" ||
    input.payment === "CONFIRMED" ||
    input.payment === "FAILED"
  ) {
    where.paymentStatus = input.payment;
  }

  const [total, orders] = await prisma.$transaction([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      include: orderInclude,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * ADMIN_ORDER_PAGE_SIZE,
      take: ADMIN_ORDER_PAGE_SIZE,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / ADMIN_ORDER_PAGE_SIZE));
  const from = total === 0 ? 0 : (page - 1) * ADMIN_ORDER_PAGE_SIZE + 1;
  const to = Math.min(page * ADMIN_ORDER_PAGE_SIZE, total);

  return {
    orders: orders.map(toOrderView),
    page,
    pageSize: ADMIN_ORDER_PAGE_SIZE,
    total,
    totalPages,
    from,
    to,
  };
}

function quantitiesByProduct(
  items: { productId: string; quantity: number; product: { name: string; stock: number } }[],
) {
  const totals = new Map<string, { name: string; quantity: number; stock: number }>();

  for (const item of items) {
    const current = totals.get(item.productId);

    if (current) {
      current.quantity += item.quantity;
    } else {
      totals.set(item.productId, {
        name: item.product.name,
        quantity: item.quantity,
        stock: item.product.stock,
      });
    }
  }

  return totals;
}

async function deductStockForOrder(
  tx: Prisma.TransactionClient,
  items: { productId: string; quantity: number; product: { name: string; stock: number } }[],
) {
  for (const [productId, line] of quantitiesByProduct(items)) {
    if (line.stock < line.quantity) {
      throw new AuthError(
        `No hay stock suficiente de ${line.name}. Hay ${line.stock} y el pedido pide ${line.quantity}.`,
        409,
      );
    }

    await tx.product.update({
      where: { id: productId },
      data: { stock: { decrement: line.quantity } },
    });
  }
}

async function restoreStockForOrder(
  tx: Prisma.TransactionClient,
  items: { productId: string; quantity: number }[],
) {
  const totals = new Map<string, number>();

  for (const item of items) {
    totals.set(item.productId, (totals.get(item.productId) ?? 0) + item.quantity);
  }

  for (const [productId, quantity] of totals) {
    await tx.product.update({
      where: { id: productId },
      data: { stock: { increment: quantity } },
    });
  }
}

export async function patchAdminOrder(
  orderId: string,
  input: { status: "PREPARING" | "SHIPPED" | "DELIVERED" | "CANCELLED" },
) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: orderInclude,
    });

    if (!order) {
      throw new AuthError("El pedido no existe", 404);
    }

    const data: Prisma.OrderUpdateInput = {};

    if (input.status !== order.status) {
      const allowed = nextFulfillmentStatuses(order.status);

      if (!allowed.includes(input.status)) {
        throw new AuthError("Ese cambio de estado no está permitido", 409);
      }

      if (input.status === "SHIPPED" && order.paymentStatus !== "CONFIRMED") {
        throw new AuthError(
          "Espera a que Wompi confirme el pago antes de marcar el pedido en camino",
          409,
        );
      }

      if (order.status === "PREPARING" && input.status === "SHIPPED") {
        await deductStockForOrder(tx, order.items);
      }

      if (order.status === "SHIPPED" && input.status === "CANCELLED") {
        await restoreStockForOrder(tx, order.items);
      }

      data.status = input.status;
    }

    const updated = await tx.order.update({
      where: { id: orderId },
      data,
      include: orderInclude,
    });

    return toOrderView(updated);
  });
}
