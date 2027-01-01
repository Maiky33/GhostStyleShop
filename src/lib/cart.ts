import type { CartLine } from "@/types/cart";

export const CART_SHIPPING_COST = 9900;

export function formatCartPrice(value: number) {
  const formatted = Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `$ ${formatted}`;
}

export function cartItemCount(items: Pick<CartLine, "quantity">[]) {
  return items.reduce((total, item) => total + item.quantity, 0);
}

export function cartSubtotal(items: Pick<CartLine, "unitPrice" | "quantity">[]) {
  return items.reduce((total, item) => total + item.unitPrice * item.quantity, 0);
}
