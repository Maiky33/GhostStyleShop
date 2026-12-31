import { ProductsManager } from "@/components/admin/products-manager";
import { listAdminProducts } from "@/services/admin-product.service";

export default async function AdminProductsPage() {
  const initial = await listAdminProducts({ page: 1 });

  return <ProductsManager initial={initial} />;
}
