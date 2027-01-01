export type CartLine = {
  id: string;
  productId: string;
  slug: string;
  name: string;
  color: string;
  size: string;
  unitPrice: number;
  quantity: number;
  imageSrc: string;
  imageAlt: string;
};

export type CartSnapshot = {
  items: CartLine[];
  count: number;
  subtotal: number;
  shipping: number;
  total: number;
};

export type PaymentMethod = "card" | "pse";

export const EMPTY_CART: CartSnapshot = {
  items: [],
  count: 0,
  subtotal: 0,
  shipping: 0,
  total: 0,
};
