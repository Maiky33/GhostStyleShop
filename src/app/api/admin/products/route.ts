import { jsonError, jsonSuccess } from "@/lib/api-response";
import { AuthError, getRequiredAdmin } from "@/lib/auth";
import { productInputSchema } from "@/lib/validations/product";
import { zodFieldErrors } from "@/lib/validations/auth";
import {
  createAdminProduct,
  FeaturedLimitError,
  listAdminProducts,
} from "@/services/admin-product.service";

export async function GET(request: Request) {
  try {
    await getRequiredAdmin();

    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get("status");
    const status =
      statusParam === "active" || statusParam === "inactive"
        ? statusParam
        : "all";

    const data = await listAdminProducts({
      q: searchParams.get("q") ?? undefined,
      categoryId: searchParams.get("categoryId") ?? undefined,
      status,
      page: Number(searchParams.get("page") ?? 1),
    });

    return jsonSuccess(data);
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("List admin products failed", error);
    return jsonError("No se pudieron cargar los productos", 500);
  }
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("El cuerpo de la petición no es válido", 400);
  }

  const parsed = productInputSchema.safeParse(body);

  if (!parsed.success) {
    const errors = zodFieldErrors(parsed.error);
    const firstError = Object.values(errors)[0]?.[0];

    return jsonError(
      firstError ?? "Revisa los datos del producto",
      400,
      errors,
    );
  }

  try {
    await getRequiredAdmin();
    const product = await createAdminProduct(parsed.data);
    return jsonSuccess({ product }, 201);
  } catch (error) {
    if (error instanceof AuthError || error instanceof FeaturedLimitError) {
      return jsonError(error.message, error.status);
    }

    console.error("Create admin product failed", error);
    return jsonError("No se pudo crear el producto", 500);
  }
}
