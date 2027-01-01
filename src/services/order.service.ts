import { Prisma } from "@/generated/prisma/client";

import {
  PAYMENT_METHODS,
  type CheckoutPaymentMethod,
} from "@/lib/orders";
import { prisma } from "@/lib/prisma";
import type { OrderView } from "@/types/order";

const orderInclude = {
  items: {
    include: {
      product: {
        include: {
          images: {
            orderBy: [{ isMain: "desc" as const }, { displayOrder: "asc" as const }],
            take: 1,
          },
        },
      },
    },
  },
} satisfies Prisma.OrderInclude;

type OrderWithItems = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

function asPaymentMethod(value: string): CheckoutPaymentMethod {
  return PAYMENT_METHODS.includes(value as CheckoutPaymentMethod)
    ? (value as CheckoutPaymentMethod)
    : "card";
}

export function toOrderView(order: OrderWithItems): OrderView {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentMethod: asPaymentMethod(order.paymentMethod),
    paymentReference: order.paymentReference,
    paymentConfirmedAt: order.paymentConfirmedAt?.toISOString() ?? null,
    total: Number(order.total),
    shippingAddress: order.shippingAddress,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    createdAt: order.createdAt.toISOString(),
    items: order.items.map((item) => ({
      id: item.id,
      name: item.product.name,
      imageUrl: item.product.images[0]?.imageUrl ?? null,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
      subtotal: Number(item.subtotal),
      size: item.size,
      color: item.color,
    })),
  };
}

export async function nextOrderNumber(tx: Prisma.TransactionClient) {
  const year = new Date().getFullYear();
  const prefix = `GS-${year}-`;
  const last = await tx.order.findFirst({
    where: { orderNumber: { startsWith: prefix } },
    orderBy: { orderNumber: "desc" },
    select: { orderNumber: true },
  });
  const sequence = last
    ? Number.parseInt(last.orderNumber.slice(prefix.length), 10) + 1
    : 1;

  return `${prefix}${String(Number.isFinite(sequence) ? sequence : 1).padStart(4, "0")}`;
}

export async function listCustomerOrders(userId: string) {
  const orders = await prisma.order.findMany({
    where: { userId },
    include: orderInclude,
    orderBy: { createdAt: "desc" },
  });

  return orders.map(toOrderView);
}

export async function getCustomerOrder(userId: string, orderNumber: string) {
  const order = await prisma.order.findFirst({
    where: { userId, orderNumber },
    include: orderInclude,
  });

  return order ? toOrderView(order) : null;
}

export { orderInclude };
