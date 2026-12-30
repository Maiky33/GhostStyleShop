import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AccountSidebar } from "@/components/account/account-sidebar";
import { getSessionPayload } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Mis pedidos — GhostStyle",
  description: "Consulta el historial de tus pedidos en GhostStyle.",
};

export default async function AccountOrdersPage() {
  const session = await getSessionPayload();

  if (!session) {
    redirect("/login");
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="text-sm text-neutral-500">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="transition-colors hover:text-black">
              Inicio
            </Link>
          </li>
          <li aria-hidden="true">›</li>
          <li>Mi cuenta</li>
          <li aria-hidden="true">›</li>
          <li className="text-black">Mis pedidos</li>
        </ol>
      </nav>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        <AccountSidebar />
        <div className="rounded-2xl border border-neutral-200 bg-white p-8">
          <h1 className="text-2xl font-semibold tracking-tight">Mis pedidos</h1>
          <p className="mt-2 text-sm text-neutral-500">
            Pronto podrás ver aquí el historial y el estado de tus compras.
          </p>
        </div>
      </div>
    </section>
  );
}
