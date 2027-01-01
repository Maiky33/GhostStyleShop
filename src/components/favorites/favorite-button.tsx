"use client";

import { useState } from "react";
import { Heart } from "lucide-react";

import { useFavorites } from "@/components/favorites/favorites-provider";
import { cn } from "@/lib/utils";

type FavoriteButtonProps = {
  slug: string;
  productName: string;
  className?: string;
  iconClassName?: string;
};

export function FavoriteButton({
  slug,
  productName,
  className,
  iconClassName,
}: FavoriteButtonProps) {
  const { isAuthenticated, isFavorite, requestAuth, toggle } = useFavorites();
  const [pending, setPending] = useState(false);
  const favorited = isFavorite(slug);

  async function handleClick(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();

    if (!isAuthenticated) {
      requestAuth();
      return;
    }

    if (pending) {
      return;
    }

    setPending(true);
    try {
      await toggle(slug);
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      aria-label={
        favorited
          ? `Quitar ${productName} de favoritos`
          : `Agregar ${productName} a favoritos`
      }
      aria-pressed={favorited}
      className={cn(
        "z-10 text-black transition-opacity hover:opacity-70 disabled:opacity-60",
        className,
        "dark:text-yellow-400",
      )}
    >
      <Heart
        className={cn("size-7 cursor-pointer", iconClassName)}
        fill={favorited ? "currentColor" : "none"}
        strokeWidth={1.75}
      />
    </button>
  );
}
