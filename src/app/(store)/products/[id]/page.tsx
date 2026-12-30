import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProductDetailView } from "@/components/products/product-detail-view";
import { getSessionPayload } from "@/lib/auth";
import { CATALOG_PRODUCTS, getProductById } from "@/lib/catalog";

type ProductPageProps = {
  params: Promise<{ id: string }>;
};

export function generateStaticParams() {
  return CATALOG_PRODUCTS.map((product) => ({ id: product.id }));
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const product = getProductById(id);

  if (!product) {
    return { title: "Producto — GhostStyle" };
  }

  return {
    title: `${product.name} — GhostStyle`,
    description: `${product.name} ${product.color} de GhostStyle.`,
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;
  const product = getProductById(id);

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
