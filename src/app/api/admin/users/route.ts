import { jsonError, jsonSuccess } from "@/lib/api-response";
import { AuthError, getRequiredAdmin } from "@/lib/auth";
import { listAdminUsers } from "@/services/admin-user.service";

export async function GET(request: Request) {
  try {
    await getRequiredAdmin();

    const { searchParams } = new URL(request.url);
    const data = await listAdminUsers({
      q: searchParams.get("q") ?? undefined,
      role: searchParams.get("role") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      page: Number(searchParams.get("page") ?? 1),
    });

    return jsonSuccess(data);
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("List admin users failed", error);
    return jsonError("No se pudieron cargar los usuarios", 500);
  }
}
