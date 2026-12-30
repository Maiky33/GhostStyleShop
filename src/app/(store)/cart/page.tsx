import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { CartView } from "@/components/cart/cart-view";
import { getSessionPayload } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Carrito — GhostStyle",
  description: "Revisa los productos de tu carrito GhostStyle.",
};

export default async function CartPage() {
  const session = await getSessionPayload();

  if (!session) {
    redirect("/login");
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <CartView />
    </section>
  );
}
