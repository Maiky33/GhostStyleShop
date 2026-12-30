import Link from "next/link";
import { ShoppingBag } from "lucide-react";

import { FavoriteButton } from "@/components/favorites/favorite-button";
import { SiteImage } from "@/components/ui/site-image";
import { cn } from "@/lib/utils";

export type ProductCardProps = {
  id: string;
  name: string;
  color: string;
  price: string;
  imageSrc?: string;
  imageAlt: string;
  material?: string;
  href?: string;
  showAddToCart?: boolean;
  className?: string;
};

export function ProductCard({
  id,
  name,
  color,
  price,
  imageSrc,
  imageAlt,
  material,
  href,
  showAddToCart = false,
  className,
}: ProductCardProps) {
  const media = (
    <SiteImage
      src={imageSrc}
      alt={imageAlt}
      fill
      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
      className="h-full w-full"
      imageClassName="object-contain p-6"
    />
  );

  const details = (
    <>
      <h3 className="text-sm font-bold uppercase tracking-[0.06em] text-black">
        {name}
      </h3>
      <p className="text-sm text-neutral-600">
        {material ? `${color} | ${material}` : color}
      </p>
      <p className="pt-1 text-sm font-bold text-black">{price}</p>
    </>
  );

  return (
    <article
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white",
        className,
      )}
    >
      <div className="relative aspect-square bg-neutral-50">
        <FavoriteButton
          slug={id}
          productName={name}
          className="absolute top-3 right-3"
        />

        {href ? (
          <Link href={href} className="absolute inset-0" aria-label={name}>
            {media}
          </Link>
        ) : (
          media
        )}
      </div>

      <div className="flex flex-1 flex-col space-y-1 px-4 pt-4 pb-4">
        {href ? (
          <Link href={href} className="space-y-1">
            {details}
          </Link>
        ) : (
          details
        )}

        {showAddToCart ? (
          <button
            type="button"
            className="mt-3 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-black text-[11px] font-bold uppercase tracking-[0.08em] text-white hover:bg-black/90"
          >
            <ShoppingBag className="size-3.5" strokeWidth={2} />
            Añadir al carrito
          </button>
        ) : null}
      </div>
    </article>
  );
}
