import { OrdersManager } from "@/components/admin/orders-manager";
import { listAdminOrders } from "@/services/admin-order.service";

export default async function AdminOrdersPage() {
  const initial = await listAdminOrders({ page: 1 });

  return <OrdersManager initial={initial} />;
}
