"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  Box,
  ChevronLeft,
  ChevronRight,
  Copy,
  GripVertical,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
} from "lucide-react";

import { FEATURED_PRODUCT_LIMIT, PRODUCT_DEPARTMENTS } from "@/lib/catalog";
import { cn } from "@/lib/utils";

function formatAdminPrice(value: number) {
  const digits = Math.round(value).toString();
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `$ ${grouped}`;
}
import type {
  AdminProduct,
  AdminProductList,
  ProductSpecification,
} from "@/types/admin";
import type { ApiResponse } from "@/types/api";

type ProductsManagerProps = {
  initial: AdminProductList;
};

type ProductFormState = {
  name: string;
  description: string;
  price: string;
  stock: string;
  categoryId: string;
  department: "hombre" | "mujer" | "unisex";
  imageUrl: string;
  galleryUrls: string[];
  isFeatured: boolean;
  specifications: ProductSpecification[];
};

const EMPTY_FORM: ProductFormState = {
  name: "",
  description: "",
  price: "",
  stock: "",
  categoryId: "",
  department: "hombre",
  imageUrl: "",
  galleryUrls: [],
  isFeatured: false,
  specifications: [
    { key: "Material", value: "" },
    { key: "Tallas", value: "" },
  ],
};

function toFormState(product: AdminProduct): ProductFormState {
  return {
    name: product.name,
    description: product.description,
    price: String(product.price),
    stock: String(product.stock),
    categoryId: product.categoryId,
    department: product.department ?? "hombre",
    imageUrl: product.imageUrl ?? "",
    galleryUrls: product.images
      .filter((image) => !image.isMain && image.imageUrl !== product.imageUrl)
      .map((image) => image.imageUrl),
    isFeatured: product.isFeatured,
    specifications:
      product.specifications.length > 0
        ? product.specifications
        : [
            { key: "Material", value: "" },
            { key: "Tallas", value: "" },
          ],
  };
}

export function ProductsManager({ initial }: ProductsManagerProps) {
  const formRef = useRef<HTMLElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [data, setData] = useState(initial);
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>({
    ...EMPTY_FORM,
    categoryId: initial.categories[0]?.id ?? "",
  });
  const [deleteTarget, setDeleteTarget] = useState<AdminProduct | null>(null);

  const editingProduct = useMemo(
    () => data.products.find((product) => product.id === editingId) ?? null,
    [data.products, editingId],
  );
  const occupiedFeaturedSlots =
    data.featuredCount - (editingProduct?.isFeatured ? 1 : 0);
  const featuredSlotsLeft = Math.max(
    0,
    FEATURED_PRODUCT_LIMIT - occupiedFeaturedSlots,
  );

  async function loadProducts(next: {
    q?: string;
    categoryId?: string;
    status?: string;
    page?: number;
  }) {
    const params = new URLSearchParams();
    const nextQuery = next.q ?? query;
    const nextCategory = next.categoryId ?? categoryId;
    const nextStatus = next.status ?? status;
    const nextPage = next.page ?? page;

    if (nextQuery) params.set("q", nextQuery);
    if (nextCategory) params.set("categoryId", nextCategory);
    if (nextStatus !== "all") params.set("status", nextStatus);
    params.set("page", String(nextPage));

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/admin/products?${params.toString()}`, {
        credentials: "include",
      });
      const payload = (await response.json()) as ApiResponse<AdminProductList>;

      if (!payload.success) {
        setError(payload.message);
        return;
      }

      setData(payload.data);
      setPage(payload.data.page);
    } catch {
      setError("No se pudieron cargar los productos");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadProducts({ q: query, page: 1 });
    }, 300);

    return () => window.clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  function resetForm() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      categoryId: data.categories[0]?.id ?? "",
    });
    setError(null);
  }

  function startCreate() {
    resetForm();
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function startEdit(product: AdminProduct) {
    setEditingId(product.id);
    setForm(toFormState(product));
    setError(null);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function parseResponseJson<T>(response: Response) {
    const text = await response.text();

    if (!text) {
      throw new Error(
        "No se pudo subir la imagen. Vuelve a desplegar para aplicar el arreglo de subidas.",
      );
    }

    try {
      return JSON.parse(text) as ApiResponse<T>;
    } catch {
      throw new Error(
        "El servidor no devolvió una respuesta válida al subir la imagen.",
      );
    }
  }

  async function uploadImageFile(file: File) {
    if (file.size > 4 * 1024 * 1024) {
      throw new Error("La imagen no puede superar 4 MB");
    }

    const signResponse = await fetch("/api/admin/uploads", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fileName: file.name,
        contentType: file.type || "image/jpeg",
        size: file.size,
      }),
    });
    const signed = await parseResponseJson<{
      signedUrl: string;
      token: string;
      path: string;
      publicUrl: string;
      contentType: string;
      url?: string;
    }>(signResponse);

    if (!signed.success) {
      throw new Error(signed.message);
    }

    if (signed.data.signedUrl) {
      const storageResponse = await fetch(signed.data.signedUrl, {
        method: "PUT",
        headers: {
          "Content-Type": signed.data.contentType,
          "x-upsert": "false",
        },
        body: file,
      });

      if (!storageResponse.ok) {
        throw new Error("Supabase rechazó la imagen. Revisa el bucket product-images.");
      }

      return signed.data.publicUrl;
    }

    if (signed.data.url) {
      return signed.data.url;
    }

    throw new Error("No se pudo preparar la subida de la imagen");
  }

  async function handleUpload(file: File, target: "main" | "gallery" = "main") {
    setUploading(true);
    setError(null);

    try {
      const url = await uploadImageFile(file);

      setForm((current) =>
        target === "main"
          ? { ...current, imageUrl: url }
          : {
              ...current,
              galleryUrls: [...current.galleryUrls, url].slice(0, 12),
            },
      );
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "No se pudo subir la imagen",
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleGalleryUpload(files: FileList | File[]) {
    setUploading(true);
    setError(null);

    try {
      const uploaded: string[] = [];

      for (const file of Array.from(files)) {
        uploaded.push(await uploadImageFile(file));
      }

      setForm((current) => ({
        ...current,
        galleryUrls: [...current.galleryUrls, ...uploaded].slice(0, 12),
      }));
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "No se pudieron subir las imágenes",
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    setError(null);

    const payloadBody = {
      name: form.name,
      description: form.description,
      price: form.price,
      stock: form.stock,
      categoryId: form.categoryId,
      department: form.department || "hombre",
      isActive: true,
      imageUrl: form.imageUrl.trim() || null,
      galleryUrls: form.galleryUrls.filter((url) => url.trim()),
      isFeatured: form.isFeatured,
      specifications: form.specifications.filter(
        (item) => item.key.trim() || item.value.trim(),
      ),
    };

    try {
      const response = await fetch(
        editingId ? `/api/admin/products/${editingId}` : "/api/admin/products",
        {
          method: editingId ? "PATCH" : "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payloadBody),
        },
      );
      const payload = (await response.json()) as ApiResponse<{ product: AdminProduct }>;

      if (!payload.success) {
        const details = payload.errors
          ? Object.values(payload.errors).flat().filter(Boolean).join(" ")
          : "";
        setError(details ? `${payload.message}. ${details}` : payload.message);
        return;
      }

      resetForm();
      await loadProducts({ page: 1 });
    } catch {
      setError("No se pudo guardar el producto");
    } finally {
      setSaving(false);
    }
  }

  async function handleDuplicate(product: AdminProduct) {
    setError(null);

    try {
      const response = await fetch(`/api/admin/products/${product.id}/duplicate`, {
        method: "POST",
        credentials: "include",
      });
      const payload = (await response.json()) as ApiResponse<{ product: AdminProduct }>;

      if (!payload.success) {
        setError(payload.message);
        return;
      }

      await loadProducts({ page: 1 });
    } catch {
      setError("No se pudo duplicar el producto");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) {
      return;
    }

    setError(null);

    try {
      const response = await fetch(`/api/admin/products/${deleteTarget.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const payload = (await response.json()) as ApiResponse<{ deleted: boolean }>;

      if (!payload.success) {
        setError(payload.message);
        setDeleteTarget(null);
        return;
      }

      if (editingId === deleteTarget.id) {
        resetForm();
      }

      setDeleteTarget(null);
      await loadProducts({});
    } catch {
      setError("No se pudo eliminar el producto");
      setDeleteTarget(null);
    }
  }

  return (
    <div className="space-y-5">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-black">
            Gestión de Productos
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Administra los productos de tu tienda. Destacados en la home:{" "}
            {data.featuredCount}/{FEATURED_PRODUCT_LIMIT}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            className="flex size-10 items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-white hover:text-black"
            aria-label="Notificaciones"
          >
            <Bell className="size-5" />
          </button>
          <button
            type="button"
            onClick={startCreate}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-black px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            <Plus className="size-4" />
            Agregar Producto
          </button>
        </div>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar producto..."
            className="h-11 w-full rounded-xl border border-neutral-200 bg-white pr-4 pl-10 text-sm outline-none placeholder:text-neutral-400 focus:border-neutral-400"
          />
        </label>

        <select
          value={categoryId}
          onChange={(event) => {
            const value = event.target.value;
            setCategoryId(value);
            void loadProducts({ categoryId: value, page: 1 });
          }}
          className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-700 outline-none focus:border-neutral-400 sm:w-56"
        >
          <option value="">Todas las categorías</option>
          {data.categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(event) => {
            const value = event.target.value;
            setStatus(value);
            void loadProducts({ status: value, page: 1 });
          }}
          className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-700 outline-none focus:border-neutral-400 sm:w-48"
        >
          <option value="all">Todos los estados</option>
          <option value="active">Activo</option>
          <option value="inactive">Inactivo</option>
        </select>
      </div>

      {error ? (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}

      <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-100 text-[11px] font-semibold tracking-wide text-neutral-400 uppercase">
                <th className="px-5 py-3 font-semibold">Imagen</th>
                <th className="px-5 py-3 font-semibold">Nombre</th>
                <th className="px-5 py-3 font-semibold">Categoría</th>
                <th className="px-5 py-3 font-semibold">Precio</th>
                <th className="px-5 py-3 font-semibold">Stock</th>
                <th className="px-5 py-3 font-semibold">Estado</th>
                <th className="px-5 py-3 font-semibold">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {data.products.map((product) => (
                <tr
                  key={product.id}
                  className="border-b border-neutral-100 last:border-b-0"
                >
                  <td className="px-5 py-3">
                    <div className="flex size-14 items-center justify-center overflow-hidden rounded-xl bg-neutral-50">
                      {product.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="size-14 object-contain"
                        />
                      ) : (
                        <Box className="size-5 text-neutral-300" />
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <p className="font-semibold text-black">
                      {product.name}
                      {product.isFeatured ? (
                        <span className="ml-2 inline-flex rounded-full bg-black px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase">
                          Destacado
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 line-clamp-1 max-w-xs text-xs text-neutral-400">
                      {product.description}
                    </p>
                  </td>
                  <td className="px-5 py-3">
                    <span className="inline-flex rounded-lg bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-600">
                      {product.categoryName}
                    </span>
                  </td>
                  <td className="px-5 py-3 font-medium text-black">
                    {formatAdminPrice(product.price)}
                  </td>
                  <td className="px-5 py-3 text-neutral-700">{product.stock}</td>
                  <td className="px-5 py-3">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
                        product.isActive
                          ? "bg-emerald-50 text-emerald-600"
                          : "bg-neutral-100 text-neutral-500",
                      )}
                    >
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          product.isActive ? "bg-emerald-500" : "bg-neutral-400",
                        )}
                      />
                      {product.isActive ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(product)}
                        className="flex size-8 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-black"
                        aria-label={`Editar ${product.name}`}
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDuplicate(product)}
                        className="flex size-8 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-black"
                        aria-label={`Duplicar ${product.name}`}
                      >
                        <Copy className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(product)}
                        className="flex size-8 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-red-50 hover:text-red-600"
                        aria-label={`Eliminar ${product.name}`}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {data.products.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-sm text-neutral-400"
                  >
                    {loading ? "Cargando productos..." : "No hay productos para mostrar"}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-neutral-100 px-5 py-3 text-sm text-neutral-500">
          <p>
            Mostrando {data.from} - {data.to} de {data.total} productos
          </p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={data.page <= 1}
              onClick={() => void loadProducts({ page: data.page - 1 })}
              className="flex size-8 items-center justify-center rounded-lg border border-neutral-200 disabled:opacity-40"
              aria-label="Página anterior"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="flex size-8 items-center justify-center rounded-lg bg-black text-xs font-semibold text-white">
              {data.page}
            </span>
            <button
              type="button"
              disabled={data.page >= data.totalPages}
              onClick={() => void loadProducts({ page: data.page + 1 })}
              className="flex size-8 items-center justify-center rounded-lg border border-neutral-200 disabled:opacity-40"
              aria-label="Página siguiente"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </section>

      <section
        ref={formRef}
        className="rounded-2xl border border-neutral-200 bg-white p-5"
      >
        <div className="mb-5 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-black text-white">
            <Box className="size-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-black">
              {editingProduct ? "Editar Producto" : "Agregar Nuevo Producto"}
            </h2>
            <p className="text-sm text-neutral-500">
              Completa la información del producto. La imagen principal y la
              galería se ven en la ficha del producto.
            </p>
          </div>
        </div>
        {error ? (
          <p className="mb-4 text-sm text-red-600" role="alert">
            {error}
          </p>
        ) : null}

        <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)_240px]">
          <div className="space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  void handleUpload(file, "main");
                }
                event.target.value = "";
              }}
            />
            <input
              ref={galleryInputRef}
              type="file"
              multiple
              accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
              className="hidden"
              onChange={(event) => {
                const files = event.target.files;
                if (files && files.length > 0) {
                  void handleGalleryUpload(files);
                }
                event.target.value = "";
              }}
            />
            <div>
              <p className="mb-2 text-sm font-medium text-black">Imagen principal</p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  const file = event.dataTransfer.files[0];
                  if (file) {
                    void handleUpload(file, "main");
                  }
                }}
                className="flex min-h-[200px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 px-4 text-center transition-colors hover:bg-neutral-100 disabled:opacity-60"
              >
                {form.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.imageUrl}
                    alt="Vista previa"
                    className="mb-3 max-h-32 object-contain"
                  />
                ) : (
                  <Upload className="mb-3 size-8 text-neutral-400" />
                )}
                <p className="text-sm font-medium text-black">
                  {uploading ? "Subiendo imagen..." : "Sube la imagen principal"}
                </p>
                <p className="mt-1 text-xs text-neutral-400">o arrástrala aquí</p>
                <span className="mt-4 inline-flex h-9 items-center rounded-lg bg-black px-3 text-xs font-semibold text-white">
                  Seleccionar archivo
                </span>
              </button>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-black">
                Galería de la ficha
              </p>
              <p className="mb-2 text-xs text-neutral-400">
                Estas fotos se ven cuando alguien abre el producto.
              </p>
              <div
                className="grid grid-cols-3 gap-2"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  if (event.dataTransfer.files.length > 0) {
                    void handleGalleryUpload(event.dataTransfer.files);
                  }
                }}
              >
                {form.galleryUrls.map((url) => (
                  <div
                    key={url}
                    className="relative overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt="" className="h-20 w-full object-contain p-1" />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          galleryUrls: current.galleryUrls.filter((item) => item !== url),
                        }))
                      }
                      className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full bg-black/70 text-white"
                      aria-label="Quitar imagen de galería"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  disabled={uploading || form.galleryUrls.length >= 12}
                  className="flex h-20 flex-col items-center justify-center rounded-xl border border-dashed border-neutral-300 text-neutral-500 hover:bg-neutral-50 disabled:opacity-50"
                >
                  <Plus className="size-4" />
                  <span className="mt-1 text-[10px] font-medium">Agregar</span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 sm:col-span-1">
              <span className="text-sm font-medium text-black">
                Nombre del producto *
              </span>
              <input
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({ ...current, name: event.target.value }))
                }
                placeholder="Ej: Hoodie Ghost"
                className="h-11 w-full rounded-xl border border-neutral-200 px-3 text-sm outline-none placeholder:text-neutral-400 focus:border-neutral-400"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-sm font-medium text-black">Categoría *</span>
              <select
                value={form.categoryId}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    categoryId: event.target.value,
                  }))
                }
                className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm outline-none focus:border-neutral-400"
              >
                <option value="">Selecciona una categoría</option>
                {data.categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-sm font-medium text-black">Género *</span>
              <select
                value={form.department}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    department: event.target.value as ProductFormState["department"],
                  }))
                }
                className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm outline-none focus:border-neutral-400"
              >
                {PRODUCT_DEPARTMENTS.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-sm font-medium text-black">Precio *</span>
              <input
                value={form.price}
                onChange={(event) =>
                  setForm((current) => ({ ...current, price: event.target.value }))
                }
                inputMode="decimal"
                placeholder="$ 0.00"
                className="h-11 w-full rounded-xl border border-neutral-200 px-3 text-sm outline-none placeholder:text-neutral-400 focus:border-neutral-400"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-sm font-medium text-black">Stock *</span>
              <input
                value={form.stock}
                onChange={(event) =>
                  setForm((current) => ({ ...current, stock: event.target.value }))
                }
                inputMode="numeric"
                placeholder="Cantidad en inventario"
                className="h-11 w-full rounded-xl border border-neutral-200 px-3 text-sm outline-none placeholder:text-neutral-400 focus:border-neutral-400"
              />
            </label>

            <label className="flex items-start gap-3 rounded-xl border border-neutral-200 px-3 py-3 sm:col-span-2">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(event) => {
                  const checked = event.target.checked;

                  if (checked && occupiedFeaturedSlots >= FEATURED_PRODUCT_LIMIT) {
                    setError(
                      `Ya hay ${FEATURED_PRODUCT_LIMIT} productos destacados. Quita el check de uno para destacar este.`,
                    );
                    return;
                  }

                  setError(null);
                  setForm((current) => ({ ...current, isFeatured: checked }));
                }}
                className="mt-0.5 size-4 rounded border-neutral-300"
              />
              <span>
                <span className="block text-sm font-medium text-black">
                  Destacado en la página principal
                </span>
                <span className="mt-0.5 block text-xs text-neutral-400">
                  {form.isFeatured
                    ? `Este producto ocupa 1 de ${FEATURED_PRODUCT_LIMIT} cupos.`
                    : featuredSlotsLeft > 0
                      ? `Quedan ${featuredSlotsLeft} cupos de ${FEATURED_PRODUCT_LIMIT}.`
                      : `Ya hay ${FEATURED_PRODUCT_LIMIT} destacados. Quita el check de otro producto para marcar este.`}
                </span>
              </span>
            </label>

            <label className="space-y-1.5 sm:col-span-2">
              <span className="text-sm font-medium text-black">Descripción *</span>
              <textarea
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                placeholder="Describe las características del producto..."
                rows={4}
                className="w-full resize-none rounded-xl border border-neutral-200 px-3 py-2.5 text-sm outline-none placeholder:text-neutral-400 focus:border-neutral-400"
              />
            </label>
          </div>

          <div className="rounded-2xl border border-neutral-200 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-black">
                Especificaciones (Opcional)
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setForm((current) => ({
                  ...current,
                  specifications: [
                    ...current.specifications,
                    { key: "", value: "" },
                  ],
                }))
              }
              className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-black text-xs font-semibold text-white"
            >
              <Plus className="size-3.5" />
              Agregar especificación
            </button>

            <div className="mt-3 space-y-2">
              {form.specifications.map((spec, index) => (
                <div key={`${spec.key}-${index}`} className="flex items-center gap-2">
                  <GripVertical className="size-4 shrink-0 text-neutral-300" />
                  <input
                    value={spec.key ? `${spec.key}: ${spec.value}` : spec.value}
                    onChange={(event) => {
                      const raw = event.target.value;
                      const separator = raw.indexOf(":");
                      const key =
                        separator === -1 ? raw : raw.slice(0, separator).trim();
                      const value =
                        separator === -1 ? "" : raw.slice(separator + 1).trim();

                      setForm((current) => ({
                        ...current,
                        specifications: current.specifications.map((item, itemIndex) =>
                          itemIndex === index ? { key, value } : item,
                        ),
                      }));
                    }}
                    placeholder="Material: Algodón"
                    className="h-10 min-w-0 flex-1 rounded-lg border border-neutral-200 px-2 text-xs outline-none focus:border-neutral-400"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        specifications: current.specifications.filter(
                          (_, itemIndex) => itemIndex !== index,
                        ),
                      }))
                    }
                    className="flex size-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-red-50 hover:text-red-600"
                    aria-label="Eliminar especificación"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={resetForm}
            className="h-11 rounded-xl px-4 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-100"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-black px-5 text-sm font-semibold text-white disabled:opacity-60"
          >
            <Save className="size-4" />
            {saving
              ? "Guardando..."
              : editingProduct
                ? "Guardar cambios"
                : "Guardar Producto"}
          </button>
        </div>
      </section>

      {deleteTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6">
            <h3 className="text-lg font-bold text-black">Eliminar producto</h3>
            <p className="mt-2 text-sm text-neutral-500">
              ¿Seguro que quieres eliminar{" "}
              <span className="font-semibold text-black">{deleteTarget.name}</span>?
              Esta acción no se puede deshacer.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="h-10 rounded-xl px-4 text-sm text-neutral-600 hover:bg-neutral-100"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void confirmDelete()}
                className="h-10 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
