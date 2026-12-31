import { jsonError, jsonSuccess } from "@/lib/api-response";
import { AuthError, getRequiredAdmin } from "@/lib/auth";
import { productInputSchema } from "@/lib/validations/product";
import { zodFieldErrors } from "@/lib/validations/auth";
import {
  deleteAdminProduct,
  FeaturedLimitError,
  updateAdminProduct,
} from "@/services/admin-product.service";

type ProductParams = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: ProductParams) {
  const { id } = await params;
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
    const product = await updateAdminProduct(id, parsed.data);

    if (!product) {
      return jsonError("El producto no existe", 404);
    }

    return jsonSuccess({ product });
  } catch (error) {
    if (error instanceof AuthError || error instanceof FeaturedLimitError) {
      return jsonError(error.message, error.status);
    }

    console.error("Update admin product failed", error);
    return jsonError("No se pudo actualizar el producto", 500);
  }
}

export async function DELETE(_request: Request, { params }: ProductParams) {
  const { id } = await params;

  try {
    await getRequiredAdmin();
    const result = await deleteAdminProduct(id);

    if (result.status === "not_found") {
      return jsonError("El producto no existe", 404);
    }

    if (result.status === "in_use") {
      return jsonError(
        "No se puede eliminar porque el producto está en pedidos existentes",
        409,
      );
    }

    return jsonSuccess({ deleted: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Delete admin product failed", error);
    return jsonError("No se pudo eliminar el producto", 500);
  }
}
