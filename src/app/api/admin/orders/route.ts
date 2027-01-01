import { jsonError, jsonSuccess } from "@/lib/api-response";
import { AuthError, getRequiredAdmin } from "@/lib/auth";
import { listAdminOrders } from "@/services/admin-order.service";

export async function GET(request: Request) {
  try {
    await getRequiredAdmin();

    const { searchParams } = new URL(request.url);
    const data = await listAdminOrders({
      q: searchParams.get("q") ?? undefined,
      fulfillment: searchParams.get("fulfillment") ?? undefined,
      payment: searchParams.get("payment") ?? undefined,
      page: Number(searchParams.get("page") ?? 1),
    });

    return jsonSuccess(data);
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("List admin orders failed", error);
    return jsonError("No se pudieron cargar los pedidos", 500);
  }
}
