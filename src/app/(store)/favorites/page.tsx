import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AccountSidebar } from "@/components/account/account-sidebar";
import { FavoritesView } from "@/components/favorites/favorites-view";
import { getSessionPayload } from "@/lib/auth";
import { listFavoriteProducts } from "@/services/favorite.service";

export const metadata: Metadata = {
  title: "Favoritos — GhostStyle",
  description: "Tus productos favoritos de GhostStyle.",
};

export default async function FavoritesPage() {
  const session = await getSessionPayload();

  if (!session) {
    redirect("/login");
  }

  const favorites = await listFavoriteProducts(session.sub);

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
          <li className="text-black">Favoritos</li>
        </ol>
      </nav>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        <AccountSidebar />
        <FavoritesView initialFavorites={favorites} />
      </div>
    </section>
  );
}
