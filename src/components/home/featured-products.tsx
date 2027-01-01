import Link from "next/link";

import { ProductCard } from "@/components/products/product-card";
import { buttonVariants } from "@/components/ui/button";
import { formatCatalogPrice } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { listFeaturedStoreProducts } from "@/services/catalog.service";

function SectionHeading({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-4">
      <div className="h-px flex-1 bg-gray-600" />
      <h2 className="shrink-0 text-sm font-bold uppercase tracking-[0.18em] text-black sm:text-base">
        {title}
      </h2>
      <div className="h-px flex-1 bg-gray-600" />
    </div>
  );
}

export async function FeaturedProducts() {
  const products = await listFeaturedStoreProducts(4);

  return (
    <section className="mx-auto w-full max-w-[1440px] bg-background py-14 sm:py-16 lg:py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading title="Productos destacados" />

        {products.length === 0 ? (
          <p className="mt-8 text-center text-sm text-neutral-500">
            Aún no hay productos destacados. Márcalos desde el panel de administración.
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                id={product.id}
                name={product.name}
                color={product.color}
                material={product.material}
                price={formatCatalogPrice(product.price)}
                imageSrc={product.imageSrc}
                imageAlt={product.imageAlt}
                href={`/products/${product.id}`}
              />
            ))}
          </div>
        )}

        <div className="mt-5 flex justify-center">
          <Link
            href="/products"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-11 rounded-md border-black px-8 text-xs font-bold uppercase tracking-[0.12em] text-black hover:bg-neutral-50",
            )}
          >
            Ver todos los productos
          </Link>
        </div>
      </div>
    </section>
  );
}
