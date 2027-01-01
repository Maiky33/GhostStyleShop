import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AccountPage } from "@/components/account/account-page";
import { AddressesManager } from "@/components/account/addresses-manager";
import { getSessionPayload } from "@/lib/auth";
import { listAccountAddresses } from "@/services/account.service";

export const metadata: Metadata = {
  title: "Direcciones — GhostStyle",
  description: "Gestiona tus direcciones de envío en GhostStyle.",
};

export default async function AccountAddressesPage() {
  const session = await getSessionPayload();

  if (!session) {
    redirect("/login");
  }

  const addresses = await listAccountAddresses(session.sub);

  return (
    <AccountPage title="Direcciones">
      <AddressesManager initialAddresses={addresses} />
    </AccountPage>
  );
}
