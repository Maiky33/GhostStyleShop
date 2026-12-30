"use client";

import Link from "next/link";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";

import { FavoriteButton } from "@/components/favorites/favorite-button";
import { useFavorites } from "@/components/favorites/favorites-provider";
import { SiteImage } from "@/components/ui/site-image";
import type { FavoriteProduct } from "@/lib/favorites";

function FavoriteCard({
  product,
  onRemove,
}: {
  product: FavoriteProduct;
  onRemove: (slug: string) => void;
}) {
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white">
      <div className="relative aspect-square bg-neutral-50">
        <FavoriteButton
          slug={product.slug}
          productName={product.name}
          className="absolute top-3 right-3"
        />

        <Link href={`/products/${product.slug}`} className="absolute inset-0" aria-label={product.name}>
          <SiteImage
            src={product.imageSrc}
            alt={product.imageAlt}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="h-full w-full"
            imageClassName="object-contain p-6"
          />
        </Link>
      </div>

      <div className="flex flex-1 flex-col px-4 pt-4 pb-4">
        <Link href={`/products/${product.slug}`}>
          <h3 className="text-sm font-bold uppercase tracking-[0.06em] text-black">
            {product.name}
          </h3>
          <p className="mt-1 text-sm text-neutral-600">
            {product.color}
            {product.size ? ` | Talla: ${product.size}` : ""}
          </p>
          <p className="mt-1 text-sm font-bold text-black">{product.price}</p>
        </Link>

        <button
          type="button"
          className="mt-4 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-black text-[11px] font-bold uppercase tracking-[0.08em] text-white hover:bg-black/90"
        >
          <ShoppingBag className="size-3.5" strokeWidth={2} />
          Añadir al carrito
        </button>

        <button
          type="button"
          onClick={() => onRemove(product.slug)}
          className="mt-2 cursor-pointer text-center text-sm text-neutral-500 underline underline-offset-2 transition-colors hover:text-black"
        >
          Eliminar
        </button>
      </div>
    </article>
  );
}

export function FavoritesView({
  initialFavorites,
}: {
  initialFavorites: FavoriteProduct[];
}) {
  const { isFavorite, remove, clear } = useFavorites();
  const favorites = initialFavorites.filter((item) => isFavorite(item.slug));

  async function removeFavorite(slug: string) {
    await remove(slug);
  }

  async function clearFavorites() {
    await clear();
  }

  const count = favorites.length;

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight text-black">
            Mis favoritos
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            {count === 1 ? "1 producto guardado" : `${count} productos guardados`}
          </p>
        </div>

        {count > 0 ? (
          <button
            type="button"
            onClick={clearFavorites}
            className="inline-flex cursor-pointer items-center gap-2 text-sm text-black transition-opacity hover:opacity-70"
          >
            <Trash2 className="size-4" strokeWidth={1.75} />
            Vaciar favoritos
          </button>
        ) : null}
      </div>

      {count > 0 ? (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {favorites.map((product) => (
            <FavoriteCard
              key={product.slug}
              product={product}
              onRemove={removeFavorite}
            />
          ))}
        </div>
      ) : (
        <p className="mt-10 text-sm text-neutral-500">
          Aún no tienes productos guardados. Explora la tienda y marca tus favoritos.
        </p>
      )}

      <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-dashed border-neutral-300 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-start gap-4 sm:items-center">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-neutral-300">
            <Heart className="size-5" strokeWidth={1.75} />
          </span>
          <div>
            <p className="font-bold text-black">¿Buscas inspiración?</p>
            <p className="mt-1 max-w-md text-sm text-neutral-500">
              Descubre nuestras nuevas colecciones y encuentra tu próximo favorito.
            </p>
          </div>
        </div>

        <Link
          href="/products?category=nuevos"
          className="inline-flex h-11 shrink-0 items-center justify-center rounded-lg border-2 border-black px-5 text-xs font-bold uppercase tracking-[0.08em] text-black transition-colors hover:bg-neutral-50"
        >
          Ver nuevos productos
        </Link>
      </div>
    </section>
  );
}
