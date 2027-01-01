import {
  PRODUCT_SIZES,
  type CatalogProduct,
  type ProductColor,
  type ProductType,
} from "@/lib/catalog";

const BASE: Array<{
  type: ProductType;
  name: string;
  color: ProductColor;
  material: string;
  price: number;
}> = [
  {
    type: "camisetas",
    name: "Camiseta Ghost",
    color: "Negro",
    material: "100% Algodón",
    price: 49900,
  },
  {
    type: "hoodies",
    name: "Hoodie Ghost",
    color: "Negro",
    material: "80% Algodón",
    price: 89900,
  },
  {
    type: "chaquetas",
    name: "Chaqueta Ghost",
    color: "Negro",
    material: "Poliéster",
    price: 119900,
  },
  {
    type: "pantalones",
    name: "Pantalón Ghost",
    color: "Negro",
    material: "Algodón",
    price: 99900,
  },
  {
    type: "gorras",
    name: "Gorra Ghost",
    color: "Negro",
    material: "Algodón",
    price: 39900,
  },
  {
    type: "accesorios",
    name: "Beanie Ghost",
    color: "Negro",
    material: "Lana",
    price: 34900,
  },
];

export const CATALOG_PRODUCTS: CatalogProduct[] = (
  ["hombre", "mujer"] as const
).flatMap((department) =>
  BASE.map((item) => ({
    id: `${department}-${item.type}`,
    name: item.name,
    description: "",
    department,
    type: item.type,
    categorySlug: item.type,
    categoryName: item.name.replace(" Ghost", ""),
    color: item.color,
    material: item.material,
    price: item.price,
    sizes: [...PRODUCT_SIZES],
    imageSrc: "",
    imageAlt: item.name,
    images: [],
    isNew: true,
    sold: 0,
    createdAt: new Date(0).toISOString(),
  })),
);
