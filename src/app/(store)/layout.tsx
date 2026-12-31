import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { FavoritesProvider } from "@/components/favorites/favorites-provider";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { TrustBar } from "@/components/layout/trust-bar";
import { getSessionPayload } from "@/lib/auth";
import { listFavoriteSlugs } from "@/services/favorite.service";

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

  if (session) {
    try {
      favoriteSlugs = await listFavoriteSlugs(session.sub);
    } catch (error) {
      console.error("Could not load favorite slugs", error);
    }
  }

  return (
    <div className="flex mx-auto w-full max-w-[1440px] min-h-screen flex-col bg-white">
      <FavoritesProvider
        isAuthenticated={Boolean(session)}
        initialSlugs={favoriteSlugs}
      >
        <Navbar />
        <div className="flex-1">{children}</div>
        <TrustBar />
        <Footer />
      </FavoritesProvider>
    </div>
  );
}
