"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Building2, CreditCard, Lock, Pencil, ShieldCheck } from "lucide-react";

import { useCart } from "@/components/cart/cart-provider";
import { SiteImage } from "@/components/ui/site-image";
import { formatCartPrice } from "@/lib/cart";
import { checkoutTotal, type CouponQuote } from "@/lib/coupon";
import { COLOMBIA_DEPARTMENTS } from "@/lib/colombia";
import { cn } from "@/lib/utils";
import type { AccountAddress, AccountProfile } from "@/types/account";
import type { ApiResponse } from "@/types/api";
import type { PaymentMethod } from "@/types/cart";
import type { PlaceOrderResult } from "@/types/order";

type CheckoutViewProps = {
  user: AccountProfile;
  addresses: AccountAddress[];
};

const STEPS = ["Carrito", "Envío", "Pago", "Confirmación"] as const;

function CardMarks() {
  return (
    <span className="mt-2 flex items-center gap-1.5">
      <span className="rounded border border-neutral-200 bg-white px-1 text-[9px] font-black tracking-tight text-[#1A1F71]">
        VISA
      </span>
      <span className="inline-flex items-center rounded border border-neutral-200 bg-white px-1">
        <span className="size-2.5 rounded-full bg-[#EB001B]" />
        <span className="-ml-1 size-2.5 rounded-full bg-[#F79E1B]/90" />
      </span>
      <span className="rounded border border-neutral-200 bg-white px-1 text-[8px] font-black tracking-tight text-[#2E77BB]">
        AMEX
      </span>
    </span>
  );
}

export function CheckoutView({ user, addresses }: CheckoutViewProps) {
  const router = useRouter();
  const { items, subtotal, shipping, replace } = useCart();
  const defaultAddress = addresses.find((item) => item.isDefault) ?? addresses[0];

  const [selectedAddressId, setSelectedAddressId] = useState(defaultAddress?.id ?? "new");
  const [recipientName, setRecipientName] = useState(
    defaultAddress?.recipientName ?? `${user.firstName} ${user.lastName}`.trim(),
  );
  const [phone, setPhone] = useState(defaultAddress?.phone ?? user.phone ?? "");
  const [street, setStreet] = useState(defaultAddress?.street ?? "");
  const [city, setCity] = useState(defaultAddress?.city ?? "");
  const [region, setRegion] = useState(defaultAddress?.region ?? "");
  const [postalCode, setPostalCode] = useState(defaultAddress?.postalCode ?? "");
  const [saveAddress, setSaveAddress] = useState(!defaultAddress);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  const [couponCode, setCouponCode] = useState("");
  const [coupon, setCoupon] = useState<CouponQuote | null>(null);
  const [couponPending, setCouponPending] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canOrder = items.length > 0;
  const discount = coupon?.discount ?? 0;
  const payable = checkoutTotal(subtotal, shipping, discount);

  const addressOptions = useMemo(
    () => [
      ...addresses.map((address) => ({
        id: address.id,
        label: `${address.label} — ${address.city}`,
      })),
      { id: "new", label: "Nueva dirección" },
    ],
    [addresses],
  );

  function applyAddress(id: string) {
    setSelectedAddressId(id);

    if (id === "new") {
      setRecipientName(`${user.firstName} ${user.lastName}`.trim());
      setPhone(user.phone ?? "");
      setStreet("");
      setCity("");
      setRegion("");
      setPostalCode("");
      setSaveAddress(true);
      return;
    }

    const address = addresses.find((item) => item.id === id);

    if (!address) {
      return;
    }

    setRecipientName(address.recipientName);
    setPhone(address.phone ?? "");
    setStreet(address.street);
    setCity(address.city);
    setRegion(address.region);
    setPostalCode(address.postalCode ?? "");
    setSaveAddress(false);
  }

  async function applyCoupon() {
    const code = couponCode.trim();

    if (!code) {
      setCouponError("Ingresa un código de cupón");
      return;
    }

    setCouponPending(true);
    setCouponError(null);

    try {
      const response = await fetch("/api/checkout/coupon", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const payload = (await response.json()) as ApiResponse<{ coupon: CouponQuote }>;

      if (!payload.success) {
        setCoupon(null);
        setCouponError(payload.message);
        return;
      }

      setCoupon(payload.data.coupon);
      setCouponCode(payload.data.coupon.code);
    } catch {
      setCoupon(null);
      setCouponError("No se pudo aplicar el cupón");
    } finally {
      setCouponPending(false);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    if (!canOrder) {
      return;
    }

    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientName,
          phone,
          street,
          city,
          region,
          postalCode,
          saveAddress: selectedAddressId === "new" ? saveAddress : false,
          paymentMethod,
          couponCode: coupon?.code ?? "",
        }),
      });
      const payload = (await response.json()) as ApiResponse<PlaceOrderResult>;

      if (!payload.success) {
        setError(payload.message);
        return;
      }

      replace({ items: [], count: 0, subtotal: 0, shipping: 0, total: 0 });

      if (payload.data.wompi) {
        const wompi = payload.data.wompi;
        const form = document.createElement("form");
        form.method = "GET";
        form.action = "https://checkout.wompi.co/p/";
        const fields: Record<string, string> = {
          "public-key": wompi.publicKey,
          currency: wompi.currency,
          "amount-in-cents": String(wompi.amountInCents),
          reference: wompi.reference,
          "signature:integrity": wompi.integrity,
          "redirect-url": `${window.location.origin}/checkout/success?order=${payload.data.orderNumber}`,
          "payment-method": wompi.paymentMethod,
        };

        for (const [name, value] of Object.entries(fields)) {
          const input = document.createElement("input");
          input.type = "hidden";
          input.name = name;
          input.value = value;
          form.appendChild(input);
        }

        document.body.appendChild(form);
        form.submit();
        return;
      }

      router.push(`/checkout/success?order=${payload.data.orderNumber}`);
      router.refresh();
    } catch {
      setError("No se pudo completar el pedido");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="pb-4">
      <h1 className="text-2xl font-black uppercase tracking-tight sm:text-[1.85rem]">
        Finalizar compra
      </h1>

      <nav className="mt-2 flex flex-wrap items-center gap-1.5 text-sm text-neutral-500">
        {STEPS.map((step, index) => (
          <span key={step} className="flex items-center gap-1.5">
            {index > 0 ? <span aria-hidden="true">›</span> : null}
            {step === "Carrito" ? (
              <Link href="/cart" className="hover:text-black">
                {step}
              </Link>
            ) : (
              <span className={step === "Envío" ? "text-black" : ""}>{step}</span>
            )}
          </span>
        ))}
      </nav>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="space-y-8">
          <section>
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-3 text-sm font-bold uppercase tracking-[0.08em]">
                <span className="grid size-7 place-items-center rounded-full bg-black text-xs text-white">
                  1
                </span>
                Datos de contacto
              </h2>
              <Link
                href="/account/profile"
                className="inline-flex items-center gap-1.5 text-sm text-neutral-600 hover:text-black"
              >
                <Pencil className="size-3.5" />
                Editar
              </Link>
            </div>
            <label className="mt-4 block space-y-1.5">
              <span className="text-sm font-medium">Correo electrónico</span>
              <input
                value={user.email}
                readOnly
                className="h-11 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-600 outline-none"
              />
            </label>
          </section>

          <section>
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-3 text-sm font-bold uppercase tracking-[0.08em]">
                <span className="grid size-7 place-items-center rounded-full bg-black text-xs text-white">
                  2
                </span>
                Dirección de envío
              </h2>
              <Link
                href="/account/addresses"
                className="inline-flex items-center gap-1.5 text-sm text-neutral-600 hover:text-black"
              >
                <Pencil className="size-3.5" />
                Editar
              </Link>
            </div>

            {addresses.length > 0 ? (
              <label className="mt-4 block space-y-1.5">
                <span className="text-sm font-medium">Direcciones guardadas</span>
                <select
                  value={selectedAddressId}
                  onChange={(event) => applyAddress(event.target.value)}
                  className="h-11 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm outline-none"
                >
                  {addressOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5 sm:col-span-1">
                <span className="text-sm font-medium">Nombre completo</span>
                <input
                  value={recipientName}
                  onChange={(event) => setRecipientName(event.target.value)}
                  placeholder="Ingresa tu nombre completo"
                  required
                  className="h-11 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm outline-none"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-sm font-medium">Teléfono</span>
                <input
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="Ingresa tu número de teléfono"
                  required
                  className="h-11 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm outline-none"
                />
              </label>
              <label className="space-y-1.5 sm:col-span-2">
                <span className="text-sm font-medium">Dirección</span>
                <input
                  value={street}
                  onChange={(event) => setStreet(event.target.value)}
                  placeholder="Ingresa tu dirección (calle, número, apartamento, etc.)"
                  required
                  className="h-11 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm outline-none"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-sm font-medium">Ciudad</span>
                <input
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  placeholder="Ingresa tu ciudad"
                  required
                  className="h-11 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm outline-none"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-sm font-medium">Departamento / Estado</span>
                <select
                  value={region}
                  onChange={(event) => setRegion(event.target.value)}
                  required
                  className="h-11 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm outline-none"
                >
                  <option value="">Selecciona tu departamento</option>
                  {COLOMBIA_DEPARTMENTS.map((department) => (
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1.5 sm:col-span-2 lg:col-span-1">
                <span className="text-sm font-medium">Código postal</span>
                <input
                  value={postalCode}
                  onChange={(event) => setPostalCode(event.target.value)}
                  placeholder="Ingresa el código postal"
                  className="h-11 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm outline-none"
                />
              </label>
            </div>

            <label className="mt-4 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={saveAddress}
                onChange={(event) => setSaveAddress(event.target.checked)}
              />
              Guardar esta dirección para futuras compras
            </label>
          </section>

          <section>
            <h2 className="flex items-center gap-3 text-sm font-bold uppercase tracking-[0.08em]">
              <span className="grid size-7 place-items-center rounded-full bg-black text-xs text-white">
                3
              </span>
              Método de pago
            </h2>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("card")}
                className={cn(
                  "flex min-h-[108px] flex-col items-center justify-center rounded-xl border px-3 py-4 text-center",
                  paymentMethod === "card" ? "border-black" : "border-neutral-300",
                )}
              >
                <CreditCard className="size-6" />
                <span className="mt-2 text-xs font-semibold">Tarjeta de crédito / débito</span>
                <CardMarks />
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("pse")}
                className={cn(
                  "flex min-h-[108px] flex-col items-center justify-center rounded-xl border px-3 py-4 text-center",
                  paymentMethod === "pse" ? "border-black" : "border-neutral-300",
                )}
              >
                <Building2 className="size-6" />
                <span className="mt-2 text-xs font-semibold">Transferencia PSE</span>
                <span className="mt-1 text-xs text-neutral-600">
                  Paga desde tu banco en Colombia
                </span>
              </button>
            </div>
          </section>
        </div>

        <aside className="rounded-2xl border border-neutral-200 p-5">
          <h2 className="text-sm font-bold uppercase tracking-[0.08em]">
            Resumen del pedido
          </h2>

          <ul className="mt-5 space-y-4">
            {items.map((item) => (
              <li key={item.id} className="flex gap-3">
                <div className="relative size-14 shrink-0 overflow-hidden rounded-md bg-neutral-50">
                  <SiteImage
                    src={item.imageSrc}
                    alt={item.imageAlt}
                    fill
                    sizes="56px"
                    className="h-full w-full"
                    imageClassName="object-contain p-1"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold uppercase tracking-[0.04em]">
                    {item.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-neutral-500">
                    Talla: {item.size} | Color: {item.color}
                  </p>
                  <p className="text-[11px] text-neutral-500">Cantidad: {item.quantity}</p>
                </div>
                <p className="text-xs font-medium">
                  {formatCartPrice(item.unitPrice * item.quantity)}
                </p>
              </li>
            ))}
          </ul>

          <div className="mt-5 border-t border-neutral-200 pt-4">
            <p className="text-sm font-medium">Cupón de descuento</p>
            {coupon ? (
              <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm">
                <span>
                  <span className="font-semibold">{coupon.code}</span>
                  <span className="text-neutral-500">
                    {" "}
                    {coupon.type === "PERCENT"
                      ? `−${coupon.value}%`
                      : `−${formatCartPrice(coupon.value)}`}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCoupon(null);
                    setCouponError(null);
                  }}
                  className="cursor-pointer text-xs text-neutral-500 underline underline-offset-2 hover:text-black"
                >
                  Quitar
                </button>
              </div>
            ) : (
              <div className="mt-2 flex gap-2">
                <input
                  value={couponCode}
                  onChange={(event) => {
                    setCouponCode(event.target.value);
                    setCouponError(null);
                  }}
                  placeholder="GHOSTFIRST"
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void applyCoupon();
                    }
                  }}
                  className="h-11 min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white px-3 text-sm uppercase outline-none"
                />
                <button
                  type="button"
                  onClick={() => void applyCoupon()}
                  disabled={couponPending}
                  className="h-11 shrink-0 cursor-pointer rounded-lg border border-black px-3 text-xs font-bold uppercase tracking-[0.08em] disabled:opacity-40"
                >
                  {couponPending ? "..." : "Aplicar"}
                </button>
              </div>
            )}
            {couponError ? (
              <p className="mt-2 text-xs text-red-600" role="alert">
                {couponError}
              </p>
            ) : null}
          </div>

          <dl className="mt-5 space-y-2 border-t border-neutral-200 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-neutral-600">Subtotal</dt>
              <dd>{formatCartPrice(subtotal)}</dd>
            </div>
            {discount > 0 ? (
              <div className="flex justify-between text-emerald-700">
                <dt>Descuento</dt>
                <dd>−{formatCartPrice(discount)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between">
              <dt className="text-neutral-600">Envío</dt>
              <dd>{formatCartPrice(shipping)}</dd>
            </div>
            <div className="flex justify-between pt-2 text-base font-bold">
              <dt>Total</dt>
              <dd>{formatCartPrice(payable)}</dd>
            </div>
            <p className="text-xs font-normal text-neutral-500">Impuestos incluidos</p>
          </dl>

          {error ? (
            <p className="mt-4 text-sm text-red-600" role="alert">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={!canOrder || pending}
            className="mt-5 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-black text-xs font-bold uppercase tracking-[0.1em] text-white disabled:opacity-40"
          >
            <Lock className="size-3.5" strokeWidth={2.25} />
            {pending ? "Procesando..." : "Realizar pedido"}
          </button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-neutral-500">
            <ShieldCheck className="size-3.5" />
            Pago 100% seguro y protegido
          </p>
        </aside>
      </div>
    </form>
  );
}
