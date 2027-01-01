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

export async function patchAdminOrder(
  orderId: string,
  input: { status?: "PREPARING" | "SHIPPED" | "DELIVERED" | "CANCELLED"; confirmPayment?: boolean },
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: orderInclude,
  });

  if (!order) {
    throw new AuthError("El pedido no existe", 404);
  }

  const data: Prisma.OrderUpdateInput = {};

  if (input.confirmPayment) {
    if (order.paymentStatus === "CONFIRMED") {
      throw new AuthError("Este pago ya está confirmado", 409);
    }

    data.paymentStatus = "CONFIRMED";
    data.paymentConfirmedAt = new Date();
  }

  if (input.status && input.status !== order.status) {
    const allowed = nextFulfillmentStatuses(order.status);

    if (!allowed.includes(input.status)) {
      throw new AuthError("Ese cambio de estado no está permitido", 409);
    }

    const paymentConfirmed =
      order.paymentStatus === "CONFIRMED" || input.confirmPayment === true;

    if (input.status === "SHIPPED" && !paymentConfirmed) {
      throw new AuthError("Confirma el pago antes de marcar el pedido en camino", 409);
    }

    data.status = input.status;
  }

  const updated = await prisma.order.update({
    where: { id: orderId },
    data,
    include: orderInclude,
  });

  return toOrderView(updated);
}
