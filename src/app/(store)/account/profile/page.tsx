import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AccountPage } from "@/components/account/account-page";
import { ProfileForm } from "@/components/account/profile-form";
import { getSessionPayload } from "@/lib/auth";
import { getUserById } from "@/services/auth.service";

export const metadata: Metadata = {
  title: "Información personal — GhostStyle",
};

export default async function AccountProfilePage() {
  const session = await getSessionPayload();

  if (!session) {
    redirect("/login");
  }

  const user = await getUserById(session.sub);

  if (!user) {
    redirect("/login");
  }

  return (
    <AccountPage title="Información personal">
      <ProfileForm
        user={{
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phone: user.phone,
        }}
      />
    </AccountPage>
  );
}
