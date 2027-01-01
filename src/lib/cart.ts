import { isProductColor } from "@/lib/catalog";
import type { CartLine, CartSnapshot } from "@/types/cart";

export const CART_SHIPPING_COST = 9900;

export function normalizeCartSize(value?: string | null) {
  const trimmed = value?.trim() ?? "";

  if (!trimmed) {
    return "";
  }

  const upper = trimmed.toUpperCase().normalize("NFD").replace(/\p{M}/gu, "");

  if (upper === "UNICA") {
    return "Única";
  }

  return trimmed.toUpperCase();
}

export function normalizeCartColor(value?: string | null) {
  const first = value?.split(/[,/|]/)[0]?.trim() ?? "";

  if (!first) {
    return "";
  }

  if (isProductColor(first)) {
    return first;
  }

  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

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

export function snapshotFromItems(items: CartLine[]): CartSnapshot {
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
