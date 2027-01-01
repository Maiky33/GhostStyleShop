"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Search, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";
import type { AdminCategoryList, AdminCategoryRecord } from "@/types/admin";
import type { ApiResponse } from "@/types/api";

type CategoriesManagerProps = {
  initial: AdminCategoryList;
};

const EMPTY_FORM = {
  name: "",
  description: "",
  isActive: true,
};

export function CategoriesManager({ initial }: CategoriesManagerProps) {
  const [data, setData] = useState(initial);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  async function load(nextPage = page) {
    setError(null);

    try {
      const params = new URLSearchParams({ page: String(nextPage) });

      if (query.trim()) {
        params.set("q", query.trim());
      }

      if (status !== "all") {
        params.set("status", status);
      }

      const response = await fetch(`/api/admin/categories?${params.toString()}`, {
        credentials: "include",
      });
      const payload = (await response.json()) as ApiResponse<AdminCategoryList>;

      if (!payload.success) {
        setError(payload.message);
        return;
      }

      setData(payload.data);
    } catch {
      setError("No se pudieron cargar las categorías");
    }
  }

  useEffect(() => {
    void load(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, status]);

  function startEdit(category: AdminCategoryRecord) {
    setEditingId(category.id);
    setForm({
      name: category.name,
      description: category.description ?? "",
      isActive: category.isActive,
    });
  }

  function startCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const response = await fetch(
        editingId ? `/api/admin/categories/${editingId}` : "/api/admin/categories",
        {
          method: editingId ? "PATCH" : "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        },
      );
      const payload = (await response.json()) as ApiResponse<{ category: AdminCategoryRecord }>;

      if (!payload.success) {
        setError(payload.message);
        return;
      }

      startCreate();
      setPage(1);
      await load(1);
    } catch {
      setError("No se pudo guardar la categoría");
    } finally {
      setPending(false);
    }
  }

  async function remove(category: AdminCategoryRecord) {
    if (!window.confirm(`¿Eliminar la categoría ${category.name}?`)) {
      return;
    }

    setPending(true);
    setError(null);

    try {
      const response = await fetch(`/api/admin/categories/${category.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const payload = (await response.json()) as ApiResponse<{ deleted: boolean }>;

      if (!payload.success) {
        setError(payload.message);
        return;
      }

      if (editingId === category.id) {
        startCreate();
      }

      await load(page);
    } catch {
      setError("No se pudo eliminar la categoría");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight">Categorías</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Organiza los tipos de producto. No se puede borrar una categoría con artículos.
          </p>
        </div>
        <button
          type="button"
          onClick={startCreate}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-black px-4 text-xs font-bold uppercase tracking-[0.08em] text-white"
        >
          <Plus className="size-4" />
          Nueva
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <form
          className="relative min-w-[220px] flex-1"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            void load(1);
          }}
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar categoría"
            className="h-11 w-full rounded-xl border border-neutral-200 bg-white pl-10 pr-3 text-sm outline-none"
          />
        </form>
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm"
        >
          <option value="all">Todas</option>
          <option value="active">Activas</option>
          <option value="inactive">Inactivas</option>
        </select>
      </div>

      {error ? (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase tracking-[0.06em] text-neutral-500">
              <tr>
                <th className="px-4 py-3 font-medium">Nombre</th>
                <th className="px-4 py-3 font-medium">Productos</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {data.categories.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-neutral-500">
                    No hay categorías
                  </td>
                </tr>
              ) : (
                data.categories.map((category) => (
                  <tr
                    key={category.id}
                    onClick={() => startEdit(category)}
                    className={cn(
                      "cursor-pointer border-b border-neutral-100 last:border-0 hover:bg-neutral-50",
                      editingId === category.id && "bg-neutral-50",
                    )}
                  >
                    <td className="px-4 py-3 font-semibold">{category.name}</td>
                    <td className="px-4 py-3">{category.productCount}</td>
                    <td className="px-4 py-3">
                      {category.isActive ? "Activa" : "Inactiva"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={pending || category.productCount > 0}
                        onClick={(event) => {
                          event.stopPropagation();
                          void remove(category);
                        }}
                        className="inline-flex size-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 disabled:opacity-30"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-3 text-sm">
            <p className="text-neutral-500">
              {data.total === 0 ? "0 categorías" : `${data.from}–${data.to} de ${data.total}`}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                className="grid size-9 place-items-center rounded-lg border border-neutral-200 disabled:opacity-40"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                disabled={page >= data.totalPages}
                onClick={() => setPage((value) => value + 1)}
                className="grid size-9 place-items-center rounded-lg border border-neutral-200 disabled:opacity-40"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        </div>

        <form
          onSubmit={(event) => void save(event)}
          className="rounded-2xl border border-neutral-200 bg-white p-5"
        >
          <h2 className="text-lg font-bold">
            {editingId ? "Editar categoría" : "Nueva categoría"}
          </h2>
          <label className="mt-4 block space-y-1.5">
            <span className="text-sm font-medium">Nombre</span>
            <input
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              required
              className="h-11 w-full rounded-lg border border-neutral-300 px-3 text-sm outline-none"
            />
          </label>
          <label className="mt-3 block space-y-1.5">
            <span className="text-sm font-medium">Descripción</span>
            <textarea
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({ ...current, description: event.target.value }))
              }
              rows={3}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none"
            />
          </label>
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) =>
                setForm((current) => ({ ...current, isActive: event.target.checked }))
              }
            />
            Activa
          </label>
          <button
            type="submit"
            disabled={pending}
            className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-lg bg-black text-xs font-bold uppercase tracking-[0.08em] text-white disabled:opacity-40"
          >
            {pending ? "Guardando..." : "Guardar"}
          </button>
        </form>
      </div>
    </div>
  );
}
