import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProductDetailView } from "@/components/products/product-detail-view";
import { getSessionPayload } from "@/lib/auth";
import { getStoreProductBySlug } from "@/services/catalog.service";

type ProductPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const product = await getStoreProductBySlug(id);

  if (!product) {
    return { title: "Producto — GhostStyle" };
  }

  return {
    title: `${product.name} — GhostStyle`,
    description: product.description || `${product.name} de GhostStyle.`,
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;
  const product = await getStoreProductBySlug(id);

  if (!product) {
    notFound();
  }

  const session = await getSessionPayload();

  return (
    <ProductDetailView
      product={product}
      isAuthenticated={Boolean(session)}
    />
  );
}
