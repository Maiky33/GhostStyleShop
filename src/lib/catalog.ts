export const CATALOG_PAGE_SIZE = 12;
export const FEATURED_PRODUCT_LIMIT = 4;
export const CATALOG_PRICE_MIN = 20000;
export const CATALOG_PRICE_MAX = 150000;

export const CATALOG_DEPARTMENTS = [
  "hombre",
  "mujer",
  "accesorios",
  "nuevos",
] as const;

export type CatalogDepartment = (typeof CATALOG_DEPARTMENTS)[number];

export const PRODUCT_DEPARTMENTS = [
  { slug: "hombre", label: "Hombre" },
  { slug: "mujer", label: "Mujer" },
  { slug: "unisex", label: "Unisex" },
] as const;

export type ProductDepartment = (typeof PRODUCT_DEPARTMENTS)[number]["slug"];

export const PRODUCT_TYPES = [
  { slug: "camisetas", label: "Camisetas" },
  { slug: "hoodies", label: "Hoodies" },
  { slug: "chaquetas", label: "Chaquetas" },
  { slug: "pantalones", label: "Pantalones" },
  { slug: "gorras", label: "Gorras" },
  { slug: "accesorios", label: "Accesorios" },
] as const;

export type ProductType = (typeof PRODUCT_TYPES)[number]["slug"];

export const PRODUCT_SIZES = ["S", "M", "L", "XL", "XXL"] as const;
export type ProductSize = (typeof PRODUCT_SIZES)[number];

export const PRODUCT_COLORS = ["Negro", "Blanco", "Gris"] as const;
export type ProductColor = (typeof PRODUCT_COLORS)[number];

export const SORT_OPTIONS = [
  { value: "best-selling", label: "Más vendidos" },
  { value: "price-asc", label: "Precio: menor a mayor" },
  { value: "price-desc", label: "Precio: mayor a menor" },
  { value: "newest", label: "Más nuevos" },
] as const;

export type CatalogSort = (typeof SORT_OPTIONS)[number]["value"];

export type StoreCategory = {
  slug: string;
  name: string;
};

export function toCategorySlug(name: string) {
  const slug = name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug || "categoria";
}

export type CatalogProduct = {
  id: string;
  name: string;
  description: string;
  department: "hombre" | "mujer" | "unisex";
  type: ProductType;
  categorySlug: string;
  categoryName: string;
  color: ProductColor;
  material: string;
  price: number;
  sizes: ProductSize[];
  imageSrc: string;
  imageAlt: string;
  images: string[];
  isNew: boolean;
  sold: number;
  createdAt: string;
};

export type CatalogFilters = {
  category?: string;
  type?: string;
  sizes: ProductSize[];
  colors: ProductColor[];
  minPrice: number;
  maxPrice: number;
  q: string;
  sort: CatalogSort;
  page: number;
};

export function productHref(id: string) {
  return `/products/${id}`;
}

export function productDescription(product: CatalogProduct) {
  if (product.description.trim()) {
    return product.description;
  }

  if (product.type === "hoodies") {
    return "Hoodie unisex con estampado frontal de nuestro icónico fantasma. Cómodo, cálido y con el estilo único de Ghost Style.";
  }

  if (product.type === "camisetas") {
    return "Camiseta con el sello Ghost Style. Algodón suave, corte cómodo y un estampado hecho para destacar.";
  }

  if (product.type === "chaquetas") {
    return "Chaqueta urbana con presencia Ghost Style. Ligera, versátil y lista para cualquier plan.";
  }

  if (product.type === "gorras" || product.type === "accesorios") {
    return "Accesorio Ghost Style para completar tu look. Detalles únicos y un diseño que se nota.";
  }

  return `${product.name} con el estilo único de Ghost Style. Cómodo, de calidad y listo para tu día a día.`;
}

export function isCatalogDepartment(value: string | undefined): value is CatalogDepartment {
  return CATALOG_DEPARTMENTS.includes(value as CatalogDepartment);
}

export function isProductType(value: string | undefined): value is ProductType {
  return PRODUCT_TYPES.some((item) => item.slug === value);
}

export function isProductSize(value: string): value is ProductSize {
  return PRODUCT_SIZES.includes(value as ProductSize);
}

export function isProductColor(value: string): value is ProductColor {
  return PRODUCT_COLORS.includes(value as ProductColor);
}

export function isCatalogSort(value: string | undefined): value is CatalogSort {
  return SORT_OPTIONS.some((item) => item.value === value);
}

export function formatCatalogPrice(value: number) {
  const grouped = Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `$ ${grouped}`;
}

export function departmentLabel(category?: string) {
  if (category === "hombre") return "Hombre";
  if (category === "mujer") return "Mujer";
  if (category === "accesorios") return "Accesorios";
  if (category === "nuevos") return "Nuevos";
  return "Catálogo";
}

export function productTypeLabel(type?: string, categories: StoreCategory[] = []) {
  if (!type) {
    return undefined;
  }

  return (
    categories.find((item) => item.slug === type)?.name ??
    PRODUCT_TYPES.find((item) => item.slug === type)?.label ??
    type.replace(/-/g, " ")
  );
}

export function catalogTitle(
  filters: Pick<CatalogFilters, "category" | "type">,
  categories: StoreCategory[] = [],
) {
  const type = productTypeLabel(filters.type, categories);
  const department = departmentLabel(filters.category);

  if (filters.category === "nuevos") {
    return type ? `${type} nuevas` : "Nuevos";
  }

  if (filters.category === "accesorios") {
    return "Accesorios";
  }

  if (type && (filters.category === "hombre" || filters.category === "mujer")) {
    return `${type} para ${department.toLowerCase()}`;
  }

  if (type) {
    return type;
  }

  if (!filters.category) {
    return "Todos los productos";
  }

  if (filters.category === "hombre" || filters.category === "mujer") {
    return `Productos para ${department.toLowerCase()}`;
  }

  return department;
}

export function parseCatalogFilters(
  searchParams: Record<string, string | string[] | undefined>,
): CatalogFilters {
  const read = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };

  const sizes = (read("size") ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(isProductSize);

  const colors = (read("color") ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(isProductColor);

  const minPrice = Number(read("minPrice"));
  const maxPrice = Number(read("maxPrice"));
  const page = Number(read("page"));
  const sortValue = read("sort");

  return {
    category: read("category"),
    type: read("type"),
    sizes,
    colors,
    minPrice:
      Number.isFinite(minPrice) && minPrice > 0 ? minPrice : CATALOG_PRICE_MIN,
    maxPrice:
      Number.isFinite(maxPrice) && maxPrice > 0 ? maxPrice : CATALOG_PRICE_MAX,
    q: (read("q") ?? "").trim(),
    sort: isCatalogSort(sortValue) ? sortValue : "best-selling",
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

function matchesDepartment(product: CatalogProduct, category?: string) {
  if (!category || !isCatalogDepartment(category)) {
    return true;
  }

  if (category === "nuevos") {
    return product.isNew;
  }

  if (category === "accesorios") {
    return product.type === "accesorios" || product.type === "gorras";
  }

  return product.department === category || product.department === "unisex";
}

export function getScopedProducts(products: CatalogProduct[], category?: string) {
  return products.filter((product) => matchesDepartment(product, category));
}

export function filterCatalogProducts(
  products: CatalogProduct[],
  filters: CatalogFilters,
) {
  const scoped = getScopedProducts(products, filters.category);

  const filtered = scoped.filter((product) => {
    if (
      filters.type &&
      product.categorySlug !== filters.type &&
      product.type !== filters.type
    ) {
      return false;
    }

    if (filters.sizes.length > 0 && !filters.sizes.some((size) => product.sizes.includes(size))) {
      return false;
    }

    if (filters.colors.length > 0 && !filters.colors.includes(product.color)) {
      return false;
    }

    if (product.price < filters.minPrice || product.price > filters.maxPrice) {
      return false;
    }

    if (filters.q) {
      const query = filters.q.toLowerCase();
      const haystack =
        `${product.name} ${product.color} ${product.material} ${product.description}`.toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }

    return true;
  });

  filtered.sort((a, b) => {
    if (filters.sort === "price-asc") return a.price - b.price;
    if (filters.sort === "price-desc") return b.price - a.price;
    if (filters.sort === "newest") {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    return b.sold - a.sold || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return filtered;
}

export function getFilterCounts(
  products: CatalogProduct[],
  category?: string,
  type?: string,
) {
  const scoped = getScopedProducts(products, category).filter((product) => {
    if (!type) {
      return true;
    }

    return product.categorySlug === type || product.type === type;
  });

  const sizes = Object.fromEntries(PRODUCT_SIZES.map((size) => [size, 0])) as Record<
    ProductSize,
    number
  >;
  const colors = Object.fromEntries(PRODUCT_COLORS.map((color) => [color, 0])) as Record<
    ProductColor,
    number
  >;

  for (const product of scoped) {
    colors[product.color] += 1;
    for (const size of product.sizes) {
      sizes[size] += 1;
    }
  }

  return { sizes, colors };
}

export function paginateProducts(products: CatalogProduct[], page: number) {
  const totalPages = Math.max(1, Math.ceil(products.length / CATALOG_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * CATALOG_PAGE_SIZE;
  const items = products.slice(start, start + CATALOG_PAGE_SIZE);

  return {
    items,
    currentPage,
    totalPages,
    total: products.length,
    from: products.length === 0 ? 0 : start + 1,
    to: Math.min(start + CATALOG_PAGE_SIZE, products.length),
  };
}
