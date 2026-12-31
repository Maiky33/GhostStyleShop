export type ProductSpecification = {
  key: string;
  value: string;
};

export type AdminProductImage = {
  id: string;
  imageUrl: string;
  altText: string | null;
  isMain: boolean;
};

export type AdminProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  stock: number;
  isActive: boolean;
  isFeatured: boolean;
  categoryId: string;
  categoryName: string;
  department: "hombre" | "mujer" | "unisex";
  imageUrl: string | null;
  images: AdminProductImage[];
  specifications: ProductSpecification[];
  createdAt: string;
};

export type AdminCategory = {
  id: string;
  name: string;
};

export type AdminProductList = {
  products: AdminProduct[];
  categories: AdminCategory[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  from: number;
  to: number;
  featuredCount: number;
};
