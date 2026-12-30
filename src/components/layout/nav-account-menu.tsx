"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Heart,
  LogOut,
  MapPin,
  ShoppingBag,
  ShoppingCart,
  User,
} from "lucide-react";

import { cn } from "@/lib/utils";

const ACCOUNT_MENU_LINKS = [
  { href: "/account/orders", label: "Mis pedidos", icon: ShoppingBag },
  { href: "/favorites", label: "Mis favoritos", icon: Heart },
  { href: "/cart", label: "Mi carrito", icon: ShoppingCart },
  { href: "/account/addresses", label: "Direcciones", icon: MapPin },
] as const;

type NavAccountMenuProps = {
  isAuthenticated: boolean;
};

export function NavAccountMenu({ isAuthenticated }: NavAccountMenuProps) {
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  async function handleLogout() {
    setPending(true);

    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
      setOpen(false);
      router.push("/");
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  if (!isAuthenticated) {
    return (
      <Link
        href="/login"
        aria-label="Iniciar sesión"
        className="text-black transition-opacity hover:opacity-70"
      >
        <User className="size-[30px]" strokeWidth={1.75} />
      </Link>
    );
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        aria-label="Mi cuenta"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((current) => !current)}
        className="text-[#F5C400] transition-opacity hover:opacity-80"
      >
        <User className="cursor-pointer size-[30px]" strokeWidth={1.75} />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-3 w-[280px] rounded-2xl border border-neutral-200 bg-white p-3 shadow-[0_12px_40px_rgba(0,0,0,0.12)]"
        >
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-neutral-100">
              <User className="size-5 text-neutral-500" strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-sm font-semibold text-black">Mi cuenta</p>
              <p className="text-xs text-neutral-500">
                Gestiona tu perfil y preferencias
              </p>
            </div>
          </div>

          <div className="my-2 h-px bg-neutral-200" />

          <nav className="flex flex-col">
            {ACCOUNT_MENU_LINKS.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-2 py-2.5 text-sm text-black transition-colors hover:bg-neutral-100"
                >
                  <Icon className="size-[18px] shrink-0" strokeWidth={1.75} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="my-2 h-px bg-neutral-200" />

          <button
            type="button"
            role="menuitem"
            onClick={handleLogout}
            disabled={pending}
            className={cn(
              "flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-black bg-white text-sm font-medium text-black transition-colors hover:bg-neutral-50 disabled:opacity-60",
            )}
          >
            <LogOut className="size-4" strokeWidth={1.75} />
            {pending ? "Saliendo..." : "Cerrar sesión"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
