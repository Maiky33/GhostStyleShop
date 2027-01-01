import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AccountPage } from "@/components/account/account-page";
import { AccountSummaryView } from "@/components/account/account-summary";
import { getSessionPayload } from "@/lib/auth";
import { getAccountSummary } from "@/services/account.service";

export const metadata: Metadata = {
  title: "Mi cuenta — GhostStyle",
};

export default async function AccountHomePage() {
  const session = await getSessionPayload();

  if (!session) {
    redirect("/login");
  }

  const summary = await getAccountSummary(session.sub);

  if (!summary) {
    redirect("/login");
  }

  return (
    <AccountPage title="Resumen">
      <AccountSummaryView summary={summary} />
    </AccountPage>
  );
}
