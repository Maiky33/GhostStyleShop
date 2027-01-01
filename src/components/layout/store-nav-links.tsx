"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { PRODUCT_TYPES, type StoreCategory } from "@/lib/catalog";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Inicio" },
  { href: "/products?category=hombre", label: "Hombre" },
  { href: "/products?category=mujer", label: "Mujer" },
  { href: "/products?category=accesorios", label: "Accesorios" },
  { href: "/products?category=nuevos", label: "Nuevos" },
] as const;

const RESERVED_CATEGORY_SLUGS = new Set([
  "hombre",
  "mujer",
  "accesorios",
  "nuevos",
  ...PRODUCT_TYPES.map((item) => item.slug),
]);

function isActive(
  href: string,
  pathname: string,
  category: string | null,
  type: string | null,
) {
  if (href === "/") {
    return pathname === "/";
  }

  const url = new URL(href, "http://localhost");
  const linkCategory = url.searchParams.get("category");
  const linkType = url.searchParams.get("type");

  if (pathname !== "/products") {
    return false;
  }

  if (linkType) {
    return type === linkType && !category;
  }

  return category === linkCategory && !type;
}

export function StoreNavLinks({
  variant = "desktop",
  categories = [],
}: {
  variant?: "desktop" | "mobile";
  categories?: StoreCategory[];
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const category = searchParams.get("category");
  const type = searchParams.get("type");
  const extraLinks = categories
    .filter((item) => !RESERVED_CATEGORY_SLUGS.has(item.slug))
    .map((item) => ({
      href: `/products?type=${item.slug}`,
      label: item.name,
    }));
  const links = [...NAV_LINKS, ...extraLinks];

  return (
    <>
      {links.map((link) => {
        const active = isActive(link.href, pathname, category, type);

        return (
          <Link
            key={`${variant}-${link.href}`}
            href={link.href}
            className={cn(
              "relative whitespace-nowrap pb-1 text-xs font-semibold uppercase tracking-[0.14em] text-black transition-opacity hover:opacity-70",
              variant === "desktop" &&
                active &&
                "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-black",
              variant === "mobile" && active && "underline underline-offset-4",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </>
  );
}
