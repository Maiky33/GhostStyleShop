import type { CheckoutPaymentMethod } from "@/lib/orders";
import type { OrderStatus, PaymentStatus } from "@/generated/prisma/client";

export type OrderItemView = {
  id: string;
  name: string;
  imageUrl: string | null;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  size: string | null;
  color: string | null;
};

export type OrderView = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: CheckoutPaymentMethod;
  paymentReference: string | null;
  paymentConfirmedAt: string | null;
  total: number;
  shippingAddress: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  createdAt: string;
  items: OrderItemView[];
};

export type AdminOrderList = {
  orders: OrderView[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  from: number;
  to: number;
};

export type WompiCheckoutPayload = {
  publicKey: string;
  amountInCents: number;
  currency: string;
  reference: string;
  integrity: string;
  paymentMethod: "CARD" | "PSE";
};

export type PlaceOrderResult = {
  orderNumber: string;
  wompi: WompiCheckoutPayload | null;
};
