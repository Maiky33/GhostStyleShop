"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";

import { formatCartPrice } from "@/lib/cart";
import { FULFILLMENT_LABELS, nextFulfillmentStatuses } from "@/lib/orders";
import {
  FulfillmentBadge,
  PaymentBadge,
  paymentMethodLabel,
} from "@/components/orders/order-status-badges";
import { cn } from "@/lib/utils";
import type { ApiResponse } from "@/types/api";
import type { AdminOrderList, OrderView } from "@/types/order";

type OrdersManagerProps = {
  initial: AdminOrderList;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function OrdersManager({ initial }: OrdersManagerProps) {
  const [data, setData] = useState(initial);
  const [query, setQuery] = useState("");
  const [fulfillment, setFulfillment] = useState("all");
  const [payment, setPayment] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState(initial.orders[0]?.id ?? null);
  const [pending, setPending] = useState(false);

  const selected =
    data.orders.find((order) => order.id === selectedId) ?? data.orders[0] ?? null;

  async function load(nextPage = page, nextQuery = query) {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({ page: String(nextPage) });

      if (nextQuery.trim()) {
        params.set("q", nextQuery.trim());
      }

      if (fulfillment !== "all") {
        params.set("fulfillment", fulfillment);
      }

      if (payment !== "all") {
        params.set("payment", payment);
      }

      const response = await fetch(`/api/admin/orders?${params.toString()}`, {
        credentials: "include",
      });
      const payload = (await response.json()) as ApiResponse<AdminOrderList>;

      if (!payload.success) {
        setError(payload.message);
        return;
      }

      setData(payload.data);
      setSelectedId((current) => {
        if (payload.data.orders.some((order) => order.id === current)) {
          return current;
        }

        return payload.data.orders[0]?.id ?? null;
      });
    } catch {
      setError("No se pudieron cargar los pedidos");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, fulfillment, payment]);

  async function patchOrder(
    order: OrderView,
    body: { status?: OrderView["status"]; confirmPayment?: boolean },
  ) {
    setPending(true);
    setError(null);

    try {
      const response = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await response.json()) as ApiResponse<{ order: OrderView }>;

      if (!payload.success) {
        setError(payload.message);
        return;
      }

      setData((current) => ({
        ...current,
        orders: current.orders.map((item) =>
          item.id === payload.data.order.id ? payload.data.order : item,
        ),
      }));
    } catch {
      setError("No se pudo actualizar el pedido");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black uppercase tracking-tight">Pedidos</h1>
        <p className="mt-1 text-sm text-neutral-500">
          El estado de preparación no cambia solo. Confirma el pago y despacha desde aquí.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <form
          className="relative min-w-[220px] flex-1"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            void load(1);
          }}
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar número, cliente o correo"
            className="h-11 w-full rounded-xl border border-neutral-200 bg-white pl-10 pr-3 text-sm outline-none"
          />
        </form>
        <select
          value={fulfillment}
          onChange={(event) => {
            setFulfillment(event.target.value);
            setPage(1);
          }}
          className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm"
        >
          <option value="all">Todos los envíos</option>
          <option value="PREPARING">En preparación</option>
          <option value="SHIPPED">En camino</option>
          <option value="DELIVERED">Entregados</option>
          <option value="CANCELLED">Cancelados</option>
        </select>
        <select
          value={payment}
          onChange={(event) => {
            setPayment(event.target.value);
            setPage(1);
          }}
          className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm"
        >
          <option value="all">Todos los pagos</option>
          <option value="PENDING">Pago pendiente</option>
          <option value="CONFIRMED">Pago confirmado</option>
          <option value="FAILED">Pago rechazado</option>
        </select>
      </div>

      {error ? (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase tracking-[0.06em] text-neutral-500">
              <tr>
                <th className="px-4 py-3 font-medium">Pedido</th>
                <th className="px-4 py-3 font-medium">Cliente</th>
                <th className="px-4 py-3 font-medium">Envío</th>
                <th className="px-4 py-3 font-medium">Pago</th>
                <th className="px-4 py-3 font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {data.orders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-neutral-500">
                    {loading ? "Cargando..." : "Aún no hay pedidos"}
                  </td>
                </tr>
              ) : (
                data.orders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => setSelectedId(order.id)}
                    className={cn(
                      "cursor-pointer border-b border-neutral-100 last:border-0 hover:bg-neutral-50",
                      selected?.id === order.id && "bg-neutral-50",
                    )}
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold">{order.orderNumber}</p>
                      <p className="text-xs text-neutral-500">{formatDate(order.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p>{order.customerName}</p>
                      <p className="text-xs text-neutral-500">{order.customerEmail}</p>
                    </td>
                    <td className="px-4 py-3">
                      <FulfillmentBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3">
                      <PaymentBadge status={order.paymentStatus} />
                    </td>
                    <td className="px-4 py-3 font-medium">{formatCartPrice(order.total)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-3 text-sm">
            <p className="text-neutral-500">
              {data.total === 0 ? "0 pedidos" : `${data.from}–${data.to} de ${data.total}`}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                className="grid size-9 place-items-center rounded-lg border border-neutral-200 disabled:opacity-40"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                disabled={page >= data.totalPages || loading}
                onClick={() => setPage((value) => value + 1)}
                className="grid size-9 place-items-center rounded-lg border border-neutral-200 disabled:opacity-40"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        </div>

        {selected ? (
          <aside className="rounded-2xl border border-neutral-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-neutral-500">
              Detalle
            </p>
            <h2 className="mt-1 text-lg font-bold">{selected.orderNumber}</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <FulfillmentBadge status={selected.status} />
              <PaymentBadge status={selected.paymentStatus} />
            </div>

            <dl className="mt-5 space-y-2 text-sm">
              <div>
                <dt className="text-neutral-500">Cliente</dt>
                <dd>{selected.customerName}</dd>
                <dd className="text-neutral-600">{selected.customerEmail}</dd>
                {selected.customerPhone ? (
                  <dd className="text-neutral-600">{selected.customerPhone}</dd>
                ) : null}
              </div>
              <div>
                <dt className="text-neutral-500">Envío</dt>
                <dd>{selected.shippingAddress}</dd>
              </div>
              <div>
                <dt className="text-neutral-500">Método de pago</dt>
                <dd>{paymentMethodLabel(selected.paymentMethod)}</dd>
              </div>
              <div>
                <dt className="text-neutral-500">Confirmación de pago</dt>
                <dd>
                  {selected.paymentStatus === "CONFIRMED"
                    ? `Confirmado${selected.paymentConfirmedAt ? ` · ${formatDate(selected.paymentConfirmedAt)}` : ""}`
                    : selected.paymentStatus === "FAILED"
                      ? "Rechazado por la pasarela"
                      : "Pendiente. Wompi lo confirma solo, o márcalo si ya lo verificaste."}
                </dd>
                {selected.paymentReference ? (
                  <dd className="text-xs text-neutral-500">Ref. {selected.paymentReference}</dd>
                ) : null}
              </div>
            </dl>

            <ul className="mt-5 space-y-2 border-t border-neutral-200 pt-4 text-sm">
              {selected.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-3">
                  <span>
                    {item.name} × {item.quantity}
                    <span className="block text-xs text-neutral-500">
                      {[item.size, item.color].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <span>{formatCartPrice(item.subtotal)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-right text-sm font-bold">
              Total {formatCartPrice(selected.total)}
            </p>

            <div className="mt-5 space-y-2">
              {selected.paymentStatus !== "CONFIRMED" ? (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => void patchOrder(selected, { confirmPayment: true })}
                  className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-emerald-700 text-xs font-bold uppercase tracking-[0.08em] text-white disabled:opacity-40"
                >
                  Confirmar pago
                </button>
              ) : null}
              {nextFulfillmentStatuses(selected.status).map((status) => (
                <button
                  key={status}
                  type="button"
                  disabled={pending}
                  onClick={() => void patchOrder(selected, { status })}
                  className={cn(
                    "inline-flex h-10 w-full items-center justify-center rounded-lg text-xs font-bold uppercase tracking-[0.08em] disabled:opacity-40",
                    status === "CANCELLED"
                      ? "border border-neutral-300"
                      : "bg-black text-white",
                  )}
                >
                  Marcar {FULFILLMENT_LABELS[status].toLowerCase()}
                </button>
              ))}
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
