"use client";

import { useState } from "react";
import { ShoppingBag } from "lucide-react";

import { useCart } from "@/components/cart/cart-provider";
import { cn } from "@/lib/utils";

type AddToCartButtonProps = {
  slug: string;
  size?: string;
  color?: string;
  quantity?: number;
  className?: string;
  label?: string;
  addedLabel?: string;
};

export function AddToCartButton({
  slug,
  size,
  color,
  quantity = 1,
  className,
  label = "Añadir al carrito",
  addedLabel = "Agregado",
}: AddToCartButtonProps) {
  const { add } = useCart();
  const [pending, setPending] = useState(false);
  const [added, setAdded] = useState(false);

  async function handleClick(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();

    if (pending) {
      return;
    }

    setPending(true);

    try {
      const ok = await add({ slug, size, color, quantity });

      if (ok) {
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1600);
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      className={cn(
        "inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-black text-[11px] font-bold uppercase tracking-[0.08em] text-white hover:bg-black/90 disabled:opacity-60",
        className,
      )}
    >
      <ShoppingBag className="size-3.5" strokeWidth={2} />
      {pending ? "Agregando..." : added ? addedLabel : label}
    </button>
  );
}
