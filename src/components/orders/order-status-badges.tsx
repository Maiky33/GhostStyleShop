import { FULFILLMENT_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/orders";
import { cn } from "@/lib/utils";
import type { OrderView } from "@/types/order";

export function FulfillmentBadge({ status }: { status: OrderView["status"] }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold",
        status === "PREPARING" && "bg-amber-100 text-amber-800",
        status === "SHIPPED" && "bg-sky-100 text-sky-800",
        status === "DELIVERED" && "bg-emerald-100 text-emerald-800",
        status === "CANCELLED" && "bg-neutral-200 text-neutral-700",
      )}
    >
      {FULFILLMENT_LABELS[status]}
    </span>
  );
}

export function PaymentBadge({ status }: { status: OrderView["paymentStatus"] }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold",
        status === "PENDING" && "bg-orange-100 text-orange-800",
        status === "CONFIRMED" && "bg-emerald-100 text-emerald-800",
        status === "FAILED" && "bg-red-100 text-red-800",
      )}
    >
      {PAYMENT_STATUS_LABELS[status]}
    </span>
  );
}

export function paymentMethodLabel(method: OrderView["paymentMethod"]) {
  return PAYMENT_METHOD_LABELS[method];
}
