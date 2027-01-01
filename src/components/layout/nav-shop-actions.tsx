"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Heart, ShoppingBag } from "lucide-react";

import { AuthRequiredModal } from "@/components/auth/auth-required-modal";
import { useCart } from "@/components/cart/cart-provider";
import { cn } from "@/lib/utils";

type NavShopActionsProps = {
  isAuthenticated: boolean;
};

export function NavShopActions({ isAuthenticated }: NavShopActionsProps) {
  const pathname = usePathname();
  const { count } = useCart();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const favoritesActive = pathname === "/favorites";
  const cartActive = pathname === "/cart" || pathname.startsWith("/checkout");

  const iconClassName =
    "cursor-pointer text-black transition-opacity hover:opacity-70";

  if (isAuthenticated) {
    return (
      <>
        <Link
          href="/favorites"
          aria-label="Favoritos"
          aria-current={favoritesActive ? "page" : undefined}
          className={cn(
            iconClassName,
            "relative pb-1",
            favoritesActive &&
              "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-black",
          )}
        >
          <Heart className="size-[30px]" strokeWidth={1.75} />
        </Link>
        <Link
          href="/cart"
          aria-label="Carrito"
          aria-current={cartActive ? "page" : undefined}
          className={cn(
            "relative",
            iconClassName,
            "pb-1",
            cartActive &&
              "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-black",
          )}
        >
          <ShoppingBag className="size-[30px]" strokeWidth={1.75} />
          {count > 0 ? (
            <span className="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-black text-[10px] font-semibold text-white">
              {count > 9 ? "9+" : count}
            </span>
          ) : null}
        </Link>
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        aria-label="Favoritos"
        className={iconClassName}
        onClick={() => setAuthModalOpen(true)}
      >
        <Heart className="size-[30px]" strokeWidth={1.75} />
      </button>
      <button
        type="button"
        aria-label="Carrito"
        className={`relative ${iconClassName}`}
        onClick={() => setAuthModalOpen(true)}
      >
        <ShoppingBag className="size-[30px]" strokeWidth={1.75} />
      </button>
      <AuthRequiredModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
    </>
  );
}
