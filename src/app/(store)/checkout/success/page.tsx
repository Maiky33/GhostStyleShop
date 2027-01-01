import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import {
  FulfillmentBadge,
  PaymentBadge,
} from "@/components/orders/order-status-badges";
import { getSessionPayload } from "@/lib/auth";
import { getCustomerOrder } from "@/services/order.service";

export const metadata: Metadata = {
  title: "Pedido realizado — GhostStyle",
};

type SuccessPageProps = {
  searchParams: Promise<{ order?: string }>;
};

export default async function CheckoutSuccessPage({ searchParams }: SuccessPageProps) {
  const session = await getSessionPayload();

  if (!session) {
    redirect("/login");
  }

  const { order: orderNumber } = await searchParams;
  const order = orderNumber
    ? await getCustomerOrder(session.sub, orderNumber)
    : null;

  return (
    <section className="mx-auto w-full max-w-2xl px-4 py-16 text-center sm:px-6">
      <h1 className="text-2xl font-black uppercase tracking-tight">
        Pedido realizado
      </h1>
      {order ? (
        <div className="mt-5 space-y-3">
          <p className="text-sm text-neutral-600">
            Número de pedido{" "}
            <span className="font-bold text-black">{order.orderNumber}</span>
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <FulfillmentBadge status={order.status} />
            <PaymentBadge status={order.paymentStatus} />
          </div>
          <p className="text-sm text-neutral-600">
            El pedido queda en preparación hasta que el equipo lo despache.
            {order.paymentStatus === "PENDING"
              ? " El pago se confirmará cuando Wompi lo apruebe, o cuando el administrador lo verifique."
              : " El pago ya quedó registrado."}
          </p>
        </div>
      ) : (
        <p className="mt-3 text-sm text-neutral-600">
          Gracias por tu compra. Guardamos tu pedido y lo verás en Mis pedidos.
        </p>
      )}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/account/orders"
          className="inline-flex h-11 items-center rounded-lg bg-black px-5 text-xs font-bold uppercase tracking-[0.08em] text-white"
        >
          Ver mis pedidos
        </Link>
        <Link
          href="/products"
          className="inline-flex h-11 items-center rounded-lg border border-black px-5 text-xs font-bold uppercase tracking-[0.08em]"
        >
          Seguir comprando
        </Link>
      </div>
    </section>
  );
}
