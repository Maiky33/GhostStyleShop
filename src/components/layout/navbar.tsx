import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";

import { NavAccountMenu } from "@/components/layout/nav-account-menu";
import { NavShopActions } from "@/components/layout/nav-shop-actions";
import { StoreNavLinks } from "@/components/layout/store-nav-links";
import { getSessionPayload } from "@/lib/auth";
import { listStoreCategories } from "@/services/catalog.service";

export async function Navbar() {
  const [session, categories] = await Promise.all([
    getSessionPayload(),
    listStoreCategories(),
  ]);

  return (
    <header className="relative z-40 mx-auto h-[100px] w-full max-w-[1440px] border-b border-foreground bg-background">
      <div className="mx-auto flex h-[100px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0" aria-label="GhostStyle inicio">
          <Image
            loading="eager"
            src="/images/Navbar/LogoNavbar.png"
            alt="GhostStyle"
            width={100}
            height={100}
            className="dark:invert"
          />
        </Link>

        <nav className="hidden flex-1 items-center justify-center gap-8 lg:flex">
          <Suspense fallback={null}>
            <StoreNavLinks categories={categories} />
          </Suspense>
        </nav>

        <div className="flex items-center gap-3 sm:gap-10">
          <NavAccountMenu isAuthenticated={Boolean(session)} />
          <NavShopActions isAuthenticated={Boolean(session)} />
        </div>
      </div>

      <nav className="border-t border-border lg:hidden">
        <div className="mx-auto flex max-w-7xl gap-5 overflow-x-auto px-4 py-3 sm:px-6">
          <Suspense fallback={null}>
            <StoreNavLinks variant="mobile" categories={categories} />
          </Suspense>
        </div>
      </nav>
    </header>
  );
}
