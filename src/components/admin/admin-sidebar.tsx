"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  LayoutGrid,
  LogOut,
  Settings,
  ShoppingCart,
  Tag,
  TicketPercent,
  Users,
} from "lucide-react";

import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/admin/products", label: "Productos", icon: LayoutGrid },
  { href: "/admin/orders", label: "Pedidos", icon: ShoppingCart },
  { href: "/admin/users", label: "Usuarios", icon: Users },
  { href: "/admin/categories", label: "Categorías", icon: Tag },
  { href: "/admin/coupons", label: "Cupones", icon: TicketPercent },
  { href: "/admin/settings", label: "Configuración", icon: Settings },
] as const;

type AdminSidebarProps = {
  firstName: string;
  lastName: string;
};

export function AdminSidebar({ firstName, lastName }: AdminSidebarProps) {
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
      router.push("/login");
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <aside className="flex w-[220px] shrink-0 flex-col border-r border-neutral-200 bg-white px-4 py-5">
      <Link href="/admin/products" className="flex items-center justify-center pb-6">
        <Image
          src="/images/Navbar/LogoNavbar.png"
          alt="Ghost Style"
          width={88}
          height={88}
          priority
          className="h-16 w-auto object-contain dark:invert"
        />
      </Link>

      <nav className="flex flex-1 flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-black",
                active && "bg-black font-semibold text-white hover:bg-black hover:text-white",
              )}
            >
              <Icon className="size-4 shrink-0" strokeWidth={1.9} />
              {item.label}
            </Link>
          );
        })}

        <button
          type="button"
          onClick={handleLogout}
          disabled={pending}
          className="mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-black disabled:opacity-60"
        >
          <LogOut className="size-4 shrink-0" strokeWidth={1.9} />
          {pending ? "Saliendo..." : "Cerrar sesión"}
        </button>
      </nav>

      <div className="mt-auto flex items-center gap-3 rounded-2xl px-1 pt-6">
        <div className="flex size-10 items-center justify-center rounded-xl bg-black text-white">
          <span className="text-lg" aria-hidden>
            ♔
          </span>
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-black">{firstName}</p>
          <p className="truncate text-xs text-neutral-500">{lastName}</p>
        </div>
      </div>
    </aside>
  );
}
