import Link from "next/link";
import { Heart, MapPin, ShoppingBag, User } from "lucide-react";

import { MAX_USER_ADDRESSES } from "@/lib/validations/account";
import type { AccountSummary } from "@/types/account";

type AccountSummaryViewProps = {
  summary: AccountSummary;
};

export function AccountSummaryView({ summary }: AccountSummaryViewProps) {
  const fullName = `${summary.user.firstName} ${summary.user.lastName}`.trim();

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-neutral-200 bg-white p-8">
        <h1 className="text-2xl font-semibold tracking-tight">Hola, {summary.user.firstName}</h1>
        <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
          Este es un resumen de tu cuenta. Desde aquí puedes ver tus datos, direcciones y pedidos.
        </p>
        <p className="mt-4 text-sm text-black">{fullName}</p>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">{summary.user.email}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          href="/account/orders"
          icon={ShoppingBag}
          label="Pedidos"
          value={String(summary.ordersCount)}
        />
        <SummaryCard
          href="/account/addresses"
          icon={MapPin}
          label="Direcciones"
          value={`${summary.addressesCount}/${MAX_USER_ADDRESSES}`}
        />
        <SummaryCard
          href="/favorites"
          icon={Heart}
          label="Favoritos"
          value={String(summary.favoritesCount)}
        />
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white p-8">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Dirección de envío</h2>
          <Link
            href="/account/addresses"
            className="text-sm font-medium text-black underline-offset-2 hover:underline"
          >
            Gestionar
          </Link>
        </div>
        {summary.defaultAddress ? (
          <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-300">
            <span className="font-medium text-black">
              {summary.defaultAddress.label}
            </span>
            <br />
            {summary.defaultAddress.street}, {summary.defaultAddress.city},{" "}
            {summary.defaultAddress.region}
          </p>
        ) : (
          <p className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">
            Aún no tienes una dirección guardada. Agrégala para usarla al comprar.
          </p>
        )}
      </div>

      <Link
        href="/account/profile"
        className="flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-5 text-sm font-medium text-black transition-colors hover:bg-neutral-50"
      >
        <User className="size-4" />
        Editar información personal
      </Link>
    </div>
  );
}

function SummaryCard({
  href,
  icon: Icon,
  label,
  value,
}: {
  href: string;
  icon: typeof Heart;
  label: string;
  value: string;
}) {
  return (
    <Link
      href={href}
      className="rounded-2xl border border-neutral-200 bg-white p-5 transition-colors hover:bg-neutral-50"
    >
      <Icon className="size-5 text-neutral-500 dark:text-neutral-400" />
      <p className="mt-4 text-2xl font-semibold text-black">{value}</p>
      <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{label}</p>
    </Link>
  );
}
