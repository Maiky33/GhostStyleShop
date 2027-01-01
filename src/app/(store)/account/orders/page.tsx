import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AccountPage } from "@/components/account/account-page";
import { OrdersList } from "@/components/account/orders-list";
import { getSessionPayload } from "@/lib/auth";
import { listCustomerOrders } from "@/services/order.service";

export const metadata: Metadata = {
  title: "Mis pedidos — GhostStyle",
  description: "Consulta el historial de tus pedidos en GhostStyle.",
};

export default async function AccountOrdersPage() {
  const session = await getSessionPayload();

  if (!session) {
    redirect("/login");
  }

  const orders = await listCustomerOrders(session.sub);

  return (
    <AccountPage title="Mis pedidos">
      <OrdersList orders={orders} />
    </AccountPage>
  );
}
