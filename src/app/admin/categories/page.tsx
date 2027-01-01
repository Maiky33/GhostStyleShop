import { CategoriesManager } from "@/components/admin/categories-manager";
import { listManageCategories } from "@/services/admin-category.service";

export default async function AdminCategoriesPage() {
  const initial = await listManageCategories({ page: 1 });

  return <CategoriesManager initial={initial} />;
}
