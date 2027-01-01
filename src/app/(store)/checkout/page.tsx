import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { CheckoutView } from "@/components/checkout/checkout-view";
import { getSessionPayload } from "@/lib/auth";
import { listAccountAddresses } from "@/services/account.service";
import { getUserById } from "@/services/auth.service";
import { getCartSnapshot } from "@/services/cart.service";

export const metadata: Metadata = {
  title: "Finalizar compra — GhostStyle",
  description: "Completa tus datos de envío y pago en GhostStyle.",
};

export default async function CheckoutPage() {
  const session = await getSessionPayload();

  if (!session) {
    redirect("/login");
  }

  const [user, addresses, cart] = await Promise.all([
    getUserById(session.sub),
    listAccountAddresses(session.sub),
    getCartSnapshot(session.sub),
  ]);

  if (!user) {
    redirect("/login");
  }

  if (cart.items.length === 0) {
    redirect("/cart");
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <CheckoutView user={user} addresses={addresses} />
    </section>
  );
}
