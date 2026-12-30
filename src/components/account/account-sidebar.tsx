"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Heart,
  IdCard,
  Lock,
  LogOut,
  MapPin,
  Settings,
  ShoppingBag,
  User,
} from "lucide-react";

import { cn } from "@/lib/utils";

const ACCOUNT_LINKS = [
  { href: "/account", label: "Resumen", icon: User, implemented: false },
  { href: "/account/profile", label: "Información personal", icon: IdCard, implemented: false },
  { href: "/account/addresses", label: "Direcciones", icon: MapPin, implemented: true },
  { href: "/account/orders", label: "Mis pedidos", icon: ShoppingBag, implemented: true },
  { href: "/favorites", label: "Favoritos", icon: Heart, implemented: true },
  { href: "/account/security", label: "Seguridad", icon: Lock, implemented: false },
  { href: "/account/settings", label: "Configuración", icon: Settings, implemented: false },
] as const;

export function AccountSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleLogout() {
    setPending(true);

    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
      router.push("/");
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <aside className="h-fit rounded-2xl border border-neutral-200 bg-white p-2">
      <nav className="flex flex-col gap-0.5">
        {ACCOUNT_LINKS.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          const className = cn(
            "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-black transition-colors hover:bg-neutral-100",
            active && "bg-neutral-100 font-semibold",
          );

          if (!item.implemented) {
            return (
              <span key={item.href} className={className}>
                <Icon className="size-[18px] shrink-0" strokeWidth={1.75} />
                {item.label}
              </span>
            );
          }

          return (
            <Link key={item.href} href={item.href} className={className}>
              <Icon className="size-[18px] shrink-0" strokeWidth={1.75} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mx-3 my-2 h-px bg-neutral-200" />

      <button
        type="button"
        onClick={handleLogout}
        disabled={pending}
        className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-black transition-colors hover:bg-neutral-100 disabled:opacity-60"
      >
        <LogOut className="size-[18px] shrink-0" strokeWidth={1.75} />
        {pending ? "Saliendo..." : "Cerrar sesión"}
      </button>
    </aside>
  );
}
