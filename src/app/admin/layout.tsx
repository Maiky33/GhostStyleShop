import { redirect } from "next/navigation";

import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { getSessionPayload } from "@/lib/auth";
import { getUserById } from "@/services/auth.service";

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getSessionPayload();

  if (!session) {
    redirect("/login");
  }

  if (session.role !== "ADMIN") {
    redirect("/");
  }

  const user = await getUserById(session.sub);

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="store-theme min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen max-w-[1440px] overflow-hidden bg-background">
        <AdminSidebar firstName={user.firstName} lastName={user.lastName} />
        <main className="min-w-0 flex-1 px-6 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
