import { jsonError, jsonSuccess } from "@/lib/api-response";
import { AuthError, getRequiredAdmin } from "@/lib/auth";
import { duplicateAdminProduct } from "@/services/admin-product.service";

type ProductParams = {
  params: Promise<{ id: string }>;
};

export async function POST(_request: Request, { params }: ProductParams) {
  const { id } = await params;

  try {
    await getRequiredAdmin();
    const product = await duplicateAdminProduct(id);

    if (!product) {
      return jsonError("El producto no existe", 404);
    }

    return jsonSuccess({ product }, 201);
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }

    console.error("Duplicate admin product failed", error);
    return jsonError("No se pudo duplicar el producto", 500);
  }
}
