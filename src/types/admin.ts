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

export type AdminListMeta = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  from: number;
  to: number;
};

export type AdminUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  role: "ADMIN" | "USER";
  isActive: boolean;
  emailVerified: boolean;
  ordersCount: number;
  lastLogin: string | null;
  createdAt: string;
};

export type AdminUserList = AdminListMeta & {
  users: AdminUser[];
};

export type AdminCategoryRecord = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  productCount: number;
  createdAt: string;
};

export type AdminCategoryList = AdminListMeta & {
  categories: AdminCategoryRecord[];
};

export type AdminCoupon = {
  id: string;
  code: string;
  description: string | null;
  type: "PERCENT" | "FIXED";
  value: number;
  minSubtotal: number;
  isActive: boolean;
  usageLimit: number | null;
  usedCount: number;
  createdAt: string;
};

export type AdminCouponList = AdminListMeta & {
  coupons: AdminCoupon[];
};
