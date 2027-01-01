import { UsersManager } from "@/components/admin/users-manager";
import { getRequiredAdmin } from "@/lib/auth";
import { listAdminUsers } from "@/services/admin-user.service";

export default async function AdminUsersPage() {
  const session = await getRequiredAdmin();
  const initial = await listAdminUsers({ page: 1 });

  return <UsersManager initial={initial} actorId={session.sub} />;
}
