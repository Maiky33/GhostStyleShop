"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Lock, Minus, Plus, Trash2 } from "lucide-react";

import { useCart } from "@/components/cart/cart-provider";
import { SiteImage } from "@/components/ui/site-image";
import { formatCartPrice } from "@/lib/cart";
import { cn } from "@/lib/utils";
import type { CartLine } from "@/types/cart";

function PaymentMarks() {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <span className="inline-flex h-7 items-center rounded border border-neutral-200 bg-white px-1.5 text-[11px] font-black tracking-tight text-[#1A1F71]">
        VISA
      </span>
      <span className="inline-flex h-7 items-center gap-0.5 rounded border border-neutral-200 bg-white px-1.5">
        <span className="size-3.5 rounded-full bg-[#EB001B]" />
        <span className="-ml-2 size-3.5 rounded-full bg-[#F79E1B]/90" />
      </span>
      <span className="inline-flex h-7 items-center rounded border border-neutral-200 bg-white px-1.5 text-[10px] font-black tracking-tight text-[#2E77BB]">
        AMEX
      </span>
      <span className="inline-flex h-7 items-center rounded border border-neutral-200 bg-white px-1.5 text-[10px] font-bold italic text-[#003087]">
        PayPal
      </span>
    </div>
  );
}

function QuantityControl({
  value,
  disabled,
  onDecrease,
  onIncrease,
}: {
  value: number;
  disabled?: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
}) {
  return (
    <div className="inline-flex h-9 items-center rounded-lg border border-neutral-300">
      <button
        type="button"
        aria-label="Disminuir cantidad"
        onClick={onDecrease}
        disabled={disabled || value <= 1}
        className="grid size-9 cursor-pointer place-items-center text-neutral-500 transition-colors hover:text-black disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Minus className="size-3.5" strokeWidth={2} />
      </button>
      <span className="min-w-6 text-center text-sm font-semibold text-black">{value}</span>
      <button
        type="button"
        aria-label="Aumentar cantidad"
        onClick={onIncrease}
        disabled={disabled}
        className="grid size-9 cursor-pointer place-items-center text-neutral-500 transition-colors hover:text-black disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Plus className="size-3.5" strokeWidth={2} />
      </button>
    </div>
  );
}

function CartRow({
  item,
  busy,
  onDecrease,
  onIncrease,
  onRemove,
}: {
  item: CartLine;
  busy?: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 border-b border-neutral-200 px-4 py-5 last:border-b-0 sm:px-5 lg:grid-cols-[minmax(0,1.6fr)_0.7fr_0.8fr_0.7fr_0.4fr] lg:items-center">
      <div className="flex items-center gap-4">
        <div className="relative size-[72px] shrink-0 overflow-hidden rounded-lg bg-neutral-50">
          <SiteImage
            src={item.imageSrc}
            alt={item.imageAlt}
            fill
            sizes="72px"
            className="h-full w-full"
            imageClassName="object-contain p-1.5"
          />
        </div>
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.04em] text-black">
            {item.name}
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            Talla: {item.size} | Color: {item.color}
          </p>
        </div>
      </div>

      <p className="hidden text-sm text-black lg:block">
        {formatCartPrice(item.unitPrice)}
      </p>

      <div className="flex items-center justify-between gap-4 lg:justify-start">
        <span className="text-sm text-neutral-500 lg:hidden">Cantidad</span>
        <QuantityControl
          value={item.quantity}
          disabled={busy}
          onDecrease={onDecrease}
          onIncrease={onIncrease}
        />
      </div>

      <div className="flex items-center justify-between lg:block">
        <span className="text-sm text-neutral-500 lg:hidden">Subtotal</span>
        <p className="text-sm font-medium text-black">
          {formatCartPrice(item.unitPrice * item.quantity)}
        </p>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          aria-label={`Eliminar ${item.name}`}
          onClick={onRemove}
          disabled={busy}
          className="cursor-pointer text-neutral-500 transition-colors hover:text-black disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Trash2 className="size-4" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
}

export function CartView() {
  const router = useRouter();
  const {
    items,
    count,
    subtotal,
    shipping,
    total,
    updatingIds,
    setQuantity,
    remove,
    flushQuantityUpdates,
  } = useCart();
  const [checkingOut, setCheckingOut] = useState(false);

  async function goToCheckout() {
    if (checkingOut) {
      return;
    }

    setCheckingOut(true);

    try {
      await flushQuantityUpdates();
      router.push("/checkout");
    } finally {
      setCheckingOut(false);
    }
  }

  return (
    <section>
      <h1 className="text-2xl font-black uppercase tracking-tight text-black sm:text-[2rem]">
        Tu carrito
      </h1>
      <p className="mt-1 text-sm text-neutral-500">
        {count > 0
          ? "Revisa los productos que has agregado."
          : "Tu carrito está vacío."}
      </p>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div>
          <div className="overflow-hidden rounded-2xl border border-neutral-200">
            {items.length > 0 ? (
              <>
                <div className="hidden grid-cols-[minmax(0,1.6fr)_0.7fr_0.8fr_0.7fr_0.4fr] gap-4 border-b border-neutral-200 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500 lg:grid">
                  <span>Producto</span>
                  <span>Precio</span>
                  <span>Cantidad</span>
                  <span>Subtotal</span>
                  <span className="text-right">Eliminar</span>
                </div>

                {items.map((item) => (
                  <CartRow
                    key={item.id}
                    item={item}
                    busy={updatingIds.includes(item.id) || checkingOut}
                    onDecrease={() => void setQuantity(item.id, item.quantity - 1)}
                    onIncrease={() => void setQuantity(item.id, item.quantity + 1)}
                    onRemove={() => void remove(item.id)}
                  />
                ))}
              </>
            ) : (
              <p className="px-5 py-10 text-sm text-neutral-500">
                No hay productos en el carrito. Sigue explorando la tienda para
                agregar tus piezas favoritas.
              </p>
            )}
          </div>

          <Link
            href="/products"
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-300 px-4 text-xs font-semibold uppercase tracking-[0.08em] text-black transition-colors hover:bg-neutral-50"
          >
            <ArrowLeft className="size-3.5" strokeWidth={2} />
            Seguir comprando
          </Link>
        </div>

        <aside className="rounded-2xl border border-neutral-200 p-5">
          <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-black">
            Resumen del pedido
          </h2>

          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-neutral-600">Subtotal</dt>
              <dd className="text-black">{formatCartPrice(subtotal)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-neutral-600">Envío</dt>
              <dd className="text-black">{formatCartPrice(shipping)}</dd>
            </div>
          </dl>

          <div className="mt-4 border-t border-neutral-200 pt-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-bold text-black">Total</p>
                <p className="mt-1 text-xs text-neutral-500">Impuestos incluidos</p>
              </div>
              <p className="text-sm font-bold text-black">{formatCartPrice(total)}</p>
            </div>
          </div>

          {items.length > 0 ? (
            <button
              type="button"
              onClick={() => void goToCheckout()}
              disabled={checkingOut}
              className={cn(
                "mt-6 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-black text-xs font-bold uppercase tracking-[0.1em] text-white transition-opacity hover:opacity-90",
                checkingOut && "cursor-not-allowed opacity-60",
              )}
            >
              <Lock className="size-3.5" strokeWidth={2.25} />
              {checkingOut ? "Guardando..." : "Finalizar compra"}
            </button>
          ) : (
            <button
              type="button"
              disabled
              className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-black text-xs font-bold uppercase tracking-[0.1em] text-white opacity-40"
            >
              <Lock className="size-3.5" strokeWidth={2.25} />
              Finalizar compra
            </button>
          )}

          <p className="mt-4 text-xs text-neutral-500">Aceptamos:</p>
          <PaymentMarks />
        </aside>
      </div>
    </section>
  );
}
