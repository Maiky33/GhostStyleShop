import type { OrderStatus, PaymentStatus } from "@/generated/prisma/client";

export const FULFILLMENT_STATUSES = [
  "PREPARING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;

export type FulfillmentStatus = (typeof FULFILLMENT_STATUSES)[number];

export const PAYMENT_METHODS = ["card", "pse"] as const;

export type CheckoutPaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABELS: Record<CheckoutPaymentMethod, string> = {
  card: "Tarjeta de crédito / débito",
  pse: "Transferencia PSE",
};

export const FULFILLMENT_LABELS: Record<OrderStatus, string> = {
  PREPARING: "En preparación",
  SHIPPED: "En camino",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: "Pago pendiente",
  CONFIRMED: "Pago confirmado",
  FAILED: "Pago rechazado",
};

export function isFulfillmentStatus(value: string): value is FulfillmentStatus {
  return FULFILLMENT_STATUSES.includes(value as FulfillmentStatus);
}

export function nextFulfillmentStatuses(current: OrderStatus): FulfillmentStatus[] {
  if (current === "PREPARING") {
    return ["SHIPPED", "CANCELLED"];
  }

  if (current === "SHIPPED") {
    return ["DELIVERED", "CANCELLED"];
  }

  return [];
}
