import type { Metadata } from "next";
import { Suspense } from "react";

import { CatalogView } from "@/components/catalog/catalog-view";
import { listStoreCategories, listStoreProducts } from "@/services/catalog.service";

export const metadata: Metadata = {
  title: "Productos — GhostStyle",
  description: "Catálogo GhostStyle de ropa urbana y freestyle.",
};

function CatalogFallback() {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-sm text-neutral-500">Cargando catálogo...</p>
    </section>
  );
}

export default async function ProductsPage() {
  const [products, categories] = await Promise.all([
    listStoreProducts(),
    listStoreCategories(),
  ]);

  return (
    <Suspense fallback={<CatalogFallback />}>
      <CatalogView products={products} categories={categories} />
    </Suspense>
  );
}
