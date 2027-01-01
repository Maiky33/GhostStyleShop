import { formatCartPrice } from "@/lib/cart";
import {
  FulfillmentBadge,
  PaymentBadge,
  paymentMethodLabel,
} from "@/components/orders/order-status-badges";
import type { OrderView } from "@/types/order";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function OrdersList({ orders }: { orders: OrderView[] }) {
  if (orders.length === 0) {
    return (
      <div className="rounded-2xl border border-neutral-200 bg-white p-8">
        <h1 className="text-2xl font-semibold tracking-tight">Mis pedidos</h1>
        <p className="mt-2 text-sm text-neutral-500">
          Cuando hagas una compra, el historial y el estado aparecerán aquí.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Mis pedidos</h1>
      {orders.map((order) => (
        <article
          key={order.id}
          className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold tracking-tight">{order.orderNumber}</p>
              <p className="mt-1 text-xs text-neutral-500">{formatDate(order.createdAt)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <FulfillmentBadge status={order.status} />
              <PaymentBadge status={order.paymentStatus} />
            </div>
          </div>

          <ul className="mt-4 space-y-2 text-sm">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-3">
                <span>
                  {item.name}
                  <span className="text-neutral-500">
                    {" "}
                    × {item.quantity}
                    {item.size ? ` · ${item.size}` : ""}
                    {item.color ? ` · ${item.color}` : ""}
                  </span>
                </span>
                <span>{formatCartPrice(item.subtotal)}</span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 pt-4 text-sm">
            <p className="text-neutral-600">{paymentMethodLabel(order.paymentMethod)}</p>
            <p className="font-bold">{formatCartPrice(order.total)}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
