import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AccountPage } from "@/components/account/account-page";
import { ThemeSettings } from "@/components/account/theme-settings";
import { getSessionPayload } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Configuración — GhostStyle",
};

export default async function AccountSettingsPage() {
  const session = await getSessionPayload();

  if (!session) {
    redirect("/login");
  }

  return (
    <AccountPage title="Configuración">
      <ThemeSettings />
    </AccountPage>
  );
}
