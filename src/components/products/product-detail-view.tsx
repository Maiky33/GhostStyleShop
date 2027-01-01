"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  BadgeCheck,
  Ghost,
  Leaf,
  Lock,
  Minus,
  Plus,
  Ruler,
  Search,
  ShoppingBag,
  X,
} from "lucide-react";

import { AuthRequiredModal } from "@/components/auth/auth-required-modal";
import { useCart } from "@/components/cart/cart-provider";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import { SiteImage } from "@/components/ui/site-image";
import {
  PRODUCT_COLORS,
  departmentLabel,
  productDescription,
  productTypeLabel,
  type CatalogProduct,
  type ProductColor,
  type ProductSize,
} from "@/lib/catalog";
import { formatCartPrice } from "@/lib/cart";
import { cn } from "@/lib/utils";

const COLOR_CLASS: Record<ProductColor, string> = {
  Negro: "bg-black",
  Blanco: "bg-white",
  Gris: "bg-neutral-400",
};

const IMAGE_LENS_SIZE = 176;
const IMAGE_ZOOM = 1.35;

const HIGHLIGHTS = [
  {
    icon: BadgeCheck,
    title: "Calidad premium",
    text: "Materiales de alta calidad para mayor durabilidad.",
  },
  {
    icon: Leaf,
    title: "Algodón 100%",
    text: "Suave, transpirable y amigable con tu piel.",
  },
  {
    icon: Ghost,
    title: "Diseño exclusivo",
    text: "Estampados únicos que te hacen destacar.",
  },
] as const;

const ACCORDIONS = [
  {
    id: "descripcion",
    title: "Descripción",
    content:
      "Prenda Ghost Style pensada para el día a día. Corte cómodo, identidad urbana y detalles que marcan la diferencia.",
  },
  {
    id: "detalles",
    title: "Detalles",
    content:
      "Etiqueta interior, costuras reforzadas y estampado de alta durabilidad. Lavar a máquina en frío y no usar blanqueador.",
  },
  {
    id: "envios",
    title: "Envíos y entregas",
    content:
      "Envíos a todo el país. El costo se calcula en el checkout según tu ciudad. Entrega estimada de 2 a 5 días hábiles.",
  },
  {
    id: "cambios",
    title: "Cambios y devoluciones",
    content:
      "Tienes hasta 30 días para cambios, siempre que la prenda esté sin uso y con etiquetas.",
  },
] as const;

type ProductDetailViewProps = {
  product: CatalogProduct;
  isAuthenticated: boolean;
};

function SizeGuide({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Cerrar guía de tallas"
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="size-guide-title"
        className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <h2 id="size-guide-title" className="text-sm font-bold uppercase tracking-[0.08em]">
            Guía de tallas
          </h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="cursor-pointer">
            <X className="size-4" />
          </button>
        </div>
        <table className="mt-4 w-full text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-200 text-neutral-500">
              <th className="py-2 font-medium">Talla</th>
              <th className="py-2 font-medium">Pecho</th>
              <th className="py-2 font-medium">Largo</th>
            </tr>
          </thead>
          <tbody>
            {[
              ["S", "86-91 cm", "66 cm"],
              ["M", "92-97 cm", "68 cm"],
              ["L", "98-103 cm", "70 cm"],
              ["XL", "104-109 cm", "72 cm"],
              ["XXL", "110-115 cm", "74 cm"],
            ].map((row) => (
              <tr key={row[0]} className="border-b border-neutral-100">
                <td className="py-2 font-semibold">{row[0]}</td>
                <td className="py-2 text-neutral-600">{row[1]}</td>
                <td className="py-2 text-neutral-600">{row[2]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ProductDetailView({
  product,
  isAuthenticated,
}: ProductDetailViewProps) {
  const router = useRouter();
  const { add } = useCart();
  const gallery =
    product.images.length > 0 ? product.images : [product.imageSrc];
  const [activeImage, setActiveImage] = useState(0);
  const [color, setColor] = useState<ProductColor>(product.color);
  const [size, setSize] = useState<ProductSize>(
    product.sizes.includes("M") ? "M" : product.sizes[0],
  );
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [zoomEnabled, setZoomEnabled] = useState(false);
  const [lens, setLens] = useState<{
    left: number;
    top: number;
    boxW: number;
    boxH: number;
  } | null>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const [openAccordion, setOpenAccordion] = useState<string | null>(null);

  const departmentHref =
    product.department === "unisex" || product.type === "accesorios"
      ? "/products?category=accesorios"
      : `/products?category=${product.department}`;
  const departmentName =
    product.department === "unisex" || product.type === "accesorios"
      ? "Accesorios"
      : departmentLabel(product.department);
  const typeName = product.categoryName || productTypeLabel(product.type) || "Productos";
  const typeHref = `${departmentHref}&type=${product.categorySlug || product.type}`;

  async function handleAddToCart() {
    if (!isAuthenticated) {
      setAuthOpen(true);
      return;
    }

    const ok = await add({
      slug: product.id,
      size,
      color,
      quantity,
    });

    if (ok) {
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1600);
    }
  }

  async function handleBuyNow() {
    if (!isAuthenticated) {
      setAuthOpen(true);
      return;
    }

    const ok = await add({
      slug: product.id,
      size,
      color,
      quantity,
    });

    if (ok) {
      router.push("/checkout");
    }
  }

  function moveLens(event: React.MouseEvent<HTMLDivElement>) {
    if (!zoomEnabled) {
      return;
    }

    const box = imageRef.current?.getBoundingClientRect();

    if (!box) {
      return;
    }

    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const half = IMAGE_LENS_SIZE / 2;

    setLens({
      left: Math.max(0, Math.min(x - half, box.width - IMAGE_LENS_SIZE)),
      top: Math.max(0, Math.min(y - half, box.height - IMAGE_LENS_SIZE)),
      boxW: box.width,
      boxH: box.height,
    });
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <nav aria-label="Breadcrumb" className="text-sm text-neutral-500">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="transition-colors hover:text-black">
              Inicio
            </Link>
          </li>
          <li aria-hidden="true">›</li>
          <li>
            <Link href={departmentHref} className="transition-colors hover:text-black">
              {departmentName}
            </Link>
          </li>
          <li aria-hidden="true">›</li>
          <li>
            <Link href={typeHref} className="transition-colors hover:text-black">
              {typeName}
            </Link>
          </li>
          <li aria-hidden="true">›</li>
          <li className="text-black">{product.name}</li>
        </ol>
      </nav>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.9fr)_240px]">
        <div className="flex gap-4">
          <div className="hidden w-[72px] shrink-0 flex-col gap-3 sm:flex">
            {gallery.map((src, index) => (
              <button
                key={`${src}-${index}`}
                type="button"
                onClick={() => setActiveImage(index)}
                className={cn(
                  "relative aspect-square overflow-hidden rounded-lg border bg-neutral-50",
                  activeImage === index ? "border-black" : "border-neutral-200",
                )}
              >
                <SiteImage
                  src={src}
                  alt=""
                  fill
                  sizes="72px"
                  className="h-full w-full"
                  imageClassName="object-contain p-1"
                />
              </button>
            ))}
          </div>

          <div
            ref={imageRef}
            className={cn(
              "relative min-h-[360px] flex-1 overflow-hidden rounded-xl bg-neutral-50 sm:min-h-[480px]",
              zoomEnabled && "cursor-crosshair",
            )}
            onMouseMove={moveLens}
            onMouseLeave={() => setLens(null)}
          >
            <FavoriteButton
              slug={product.id}
              productName={product.name}
              className="absolute top-4 right-4 z-20"
            />

            <SiteImage
              src={gallery[activeImage] ?? product.imageSrc}
              alt={product.imageAlt}
              fill
              sizes="(max-width: 1024px) 90vw, 520px"
              className="h-full w-full"
              imageClassName="object-contain p-8"
            />

            {zoomEnabled && lens ? (
              <div
                className="pointer-events-none absolute z-10 overflow-hidden rounded-md border-2 border-white shadow-lg ring-1 ring-black/15"
                style={{
                  width: IMAGE_LENS_SIZE,
                  height: IMAGE_LENS_SIZE,
                  left: lens.left,
                  top: lens.top,
                }}
              >
                <div
                  className="absolute"
                  style={{
                    width: lens.boxW * IMAGE_ZOOM,
                    height: lens.boxH * IMAGE_ZOOM,
                    left: -lens.left * IMAGE_ZOOM,
                    top: -lens.top * IMAGE_ZOOM,
                  }}
                >
                  <SiteImage
                    src={gallery[activeImage] ?? product.imageSrc}
                    alt=""
                    fill
                    sizes="520px"
                    className="h-full w-full"
                    imageClassName="object-contain p-8"
                  />
                </div>
              </div>
            ) : null}

            <button
              type="button"
              aria-label={zoomEnabled ? "Desactivar zoom" : "Activar zoom"}
              aria-pressed={zoomEnabled}
              onClick={() => {
                setZoomEnabled((current) => !current);
                setLens(null);
              }}
              className={cn(
                "absolute right-4 bottom-4 z-20 grid size-8 cursor-pointer place-items-center rounded-full shadow-sm transition-colors",
                zoomEnabled
                  ? "bg-black text-white"
                  : "bg-white/90 text-black hover:opacity-80",
              )}
            >
              <Search className="size-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div>
          {product.isNew ? (
            <span className="inline-flex bg-black px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white">
              Nuevo
            </span>
          ) : null}

          <h1 className="mt-3 text-[clamp(1.8rem,3vw,2.5rem)] font-black uppercase leading-none tracking-tight text-black">
            {product.name}
          </h1>
          <p className="mt-3 text-2xl font-bold text-black">
            {formatCartPrice(product.price)}
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            IVA incluido. Envío calculado en el checkout.
          </p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-neutral-600">
            {productDescription(product)}
          </p>

          <div className="mt-6">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-black">
              Color: <span className="font-normal">{color}</span>
            </p>
            <div className="mt-2 flex gap-2">
              {PRODUCT_COLORS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-label={option}
                  onClick={() => setColor(option)}
                  className={cn(
                    "size-7 cursor-pointer rounded-full border",
                    COLOR_CLASS[option],
                    color === option ? "border-black ring-2 ring-black ring-offset-2" : "border-neutral-300",
                  )}
                />
              ))}
            </div>
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-black">
                Talla: <span className="font-normal">{size}</span>
              </p>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-neutral-500 underline-offset-2 hover:text-black hover:underline"
              >
                <Ruler className="size-3.5" strokeWidth={1.75} />
                Guía de tallas
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {product.sizes.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setSize(option)}
                  className={cn(
                    "grid h-9 min-w-9 cursor-pointer place-items-center rounded-md border px-2 text-sm",
                    size === option
                      ? "border-black bg-black text-white"
                      : "border-neutral-300 bg-white text-black hover:border-black",
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <div className="inline-flex h-12 items-center rounded-lg border border-neutral-300">
              <button
                type="button"
                aria-label="Disminuir cantidad"
                onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                disabled={quantity <= 1}
                className="grid size-12 cursor-pointer place-items-center disabled:opacity-40"
              >
                <Minus className="size-3.5" />
              </button>
              <span className="min-w-8 text-center text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                aria-label="Aumentar cantidad"
                onClick={() => setQuantity((current) => current + 1)}
                className="grid size-12 cursor-pointer place-items-center"
              >
                <Plus className="size-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              className="inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-black px-4 text-xs font-bold uppercase tracking-[0.08em] text-white hover:bg-black/90"
            >
              <ShoppingBag className="size-4" strokeWidth={2} />
              {added ? "Agregado" : "Añadir al carrito"}
            </button>
          </div>

          <button
            type="button"
            onClick={handleBuyNow}
            className="mt-3 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-black text-xs font-bold uppercase tracking-[0.08em] text-black hover:bg-neutral-50"
          >
            <Lock className="size-3.5" strokeWidth={2} />
            Comprar ahora
          </button>
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-2 xl:col-span-1">
          <div className="rounded-2xl border border-neutral-200 p-4">
            <ul className="space-y-4">
              {HIGHLIGHTS.map((item) => (
                <li key={item.title} className="flex gap-3">
                  <item.icon className="mt-0.5 size-5 shrink-0" strokeWidth={1.6} />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.08em] text-black">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-neutral-500">{item.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="overflow-hidden rounded-2xl border border-neutral-200">
            {ACCORDIONS.map((item) => {
              const open = openAccordion === item.id;
              const content =
                item.id === "descripcion" ? productDescription(product) : item.content;

              return (
                <div key={item.id} className="border-b border-neutral-200 last:border-b-0">
                  <button
                    type="button"
                    onClick={() => setOpenAccordion(open ? null : item.id)}
                    className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.08em]"
                    aria-expanded={open}
                  >
                    {item.title}
                    <span className="text-lg leading-none">{open ? "−" : "+"}</span>
                  </button>
                  {open ? (
                    <p className="px-4 pb-3 text-xs leading-relaxed whitespace-pre-line text-neutral-500">
                      {content}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      <SizeGuide open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />
      <AuthRequiredModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </section>
  );
}
