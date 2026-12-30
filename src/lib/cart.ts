import { HOME_IMAGES } from "@/lib/site-images";

export type CartItem = {
  id: string;
  name: string;
  color: string;
  size: string;
  unitPrice: number;
  quantity: number;
  imageSrc: string;
  imageAlt: string;
};

export const CART_SHIPPING_COST = 9900;

export const INITIAL_CART_ITEMS: CartItem[] = [
  {
    id: "hoodie-ghost",
    name: "Hoodie Ghost",
    color: "Negro",
    size: "M",
    unitPrice: 89900,
    quantity: 1,
    imageSrc: HOME_IMAGES.products.hoodie,
    imageAlt: "Hoodie Ghost negro",
  },
  {
    id: "camiseta-ghost",
    name: "Camiseta Ghost",
    color: "Blanco",
    size: "L",
    unitPrice: 49900,
    quantity: 1,
    imageSrc: HOME_IMAGES.products.tshirt,
    imageAlt: "Camiseta Ghost blanca",
  },
  {
    id: "gorra-ghost",
    name: "Gorra Ghost",
    color: "Negro",
    size: "Única",
    unitPrice: 39900,
    quantity: 1,
    imageSrc: HOME_IMAGES.products.cap,
    imageAlt: "Gorra Ghost negra",
  },
];

export function formatCartPrice(value: number) {
  const formatted = Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `$ ${formatted}`;
}

export function cartItemCount(items: CartItem[]) {
  return items.reduce((total, item) => total + item.quantity, 0);
}

export function cartSubtotal(items: CartItem[]) {
  return items.reduce((total, item) => total + item.unitPrice * item.quantity, 0);
}
