import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { CartProvider } from "@/components/cart/cart-provider";
import { FavoritesProvider } from "@/components/favorites/favorites-provider";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { TrustBar } from "@/components/layout/trust-bar";
import { getSessionPayload } from "@/lib/auth";
import { getCartSnapshot } from "@/services/cart.service";
import { listFavoriteSlugs } from "@/services/favorite.service";
import { EMPTY_CART, type CartSnapshot } from "@/types/cart";

export const metadata: Metadata = {
  title: "GhostStyle — Urban & Freestyle Clothing",
  description:
    "GhostStyle e-commerce platform for urban and freestyle clothing.",
};

export default async function StoreLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getSessionPayload();

  if (session?.role === "ADMIN") {
    redirect("/admin");
  }

  let favoriteSlugs: string[] = [];
  let initialCart: CartSnapshot = EMPTY_CART;

  if (session) {
    try {
      favoriteSlugs = await listFavoriteSlugs(session.sub);
    } catch (error) {
      console.error("Could not load favorite slugs", error);
    }

    try {
      initialCart = await getCartSnapshot(session.sub);
    } catch (error) {
      console.error("Could not load cart", error);
    }
  }

  return (
    <div className="store-theme mx-auto flex min-h-screen w-full max-w-[1440px] flex-col bg-background text-foreground">
      <FavoritesProvider
        isAuthenticated={Boolean(session)}
        initialSlugs={favoriteSlugs}
      >
        <CartProvider
          isAuthenticated={Boolean(session)}
          initialCart={initialCart}
        >
          <Navbar />
          <div className="flex-1">{children}</div>
          <TrustBar />
          <Footer />
        </CartProvider>
      </FavoritesProvider>
    </div>
  );
}
