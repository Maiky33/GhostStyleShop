"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";

import { cn } from "@/lib/utils";
import type { AdminUser, AdminUserList } from "@/types/admin";
import type { ApiResponse } from "@/types/api";

type UsersManagerProps = {
  initial: AdminUserList;
  actorId: string;
};

function formatDate(value: string | null) {
  if (!value) {
    return "Nunca";
  }

  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function UsersManager({ initial, actorId }: UsersManagerProps) {
  const [data, setData] = useState(initial);
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [selectedId, setSelectedId] = useState(initial.users[0]?.id ?? null);

  const selected =
    data.users.find((user) => user.id === selectedId) ?? data.users[0] ?? null;

  async function load(nextPage = page) {
    setError(null);

    try {
      const params = new URLSearchParams({ page: String(nextPage) });

      if (query.trim()) {
        params.set("q", query.trim());
      }

      if (role !== "all") {
        params.set("role", role);
      }

      if (status !== "all") {
        params.set("status", status);
      }

      const response = await fetch(`/api/admin/users?${params.toString()}`, {
        credentials: "include",
      });
      const payload = (await response.json()) as ApiResponse<AdminUserList>;

      if (!payload.success) {
        setError(payload.message);
        return;
      }

      setData(payload.data);
      setSelectedId((current) =>
        payload.data.users.some((user) => user.id === current)
          ? current
          : (payload.data.users[0]?.id ?? null),
      );
    } catch {
      setError("No se pudieron cargar los usuarios");
    }
  }

  useEffect(() => {
    void load(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, role, status]);

  async function patchUser(user: AdminUser, body: { isActive?: boolean; role?: "ADMIN" | "USER" }) {
    setPending(true);
    setError(null);

    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await response.json()) as ApiResponse<{ user: AdminUser }>;

      if (!payload.success) {
        setError(payload.message);
        return;
      }

      setData((current) => ({
        ...current,
        users: current.users.map((item) =>
          item.id === payload.data.user.id ? payload.data.user : item,
        ),
      }));
    } catch {
      setError("No se pudo actualizar el usuario");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black uppercase tracking-tight">Usuarios</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Consulta cuentas, activa o desactiva y cambia el rol.
        </p>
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
            placeholder="Buscar nombre o correo"
            className="h-11 w-full rounded-xl border border-neutral-200 bg-white pl-10 pr-3 text-sm outline-none"
          />
        </form>
        <select
          value={role}
          onChange={(event) => {
            setRole(event.target.value);
            setPage(1);
          }}
          className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm"
        >
          <option value="all">Todos los roles</option>
          <option value="USER">Clientes</option>
          <option value="ADMIN">Administradores</option>
        </select>
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm"
        >
          <option value="all">Todos</option>
          <option value="active">Activos</option>
          <option value="inactive">Inactivos</option>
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
                <th className="px-4 py-3 font-medium">Usuario</th>
                <th className="px-4 py-3 font-medium">Rol</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 font-medium">Pedidos</th>
              </tr>
            </thead>
            <tbody>
              {data.users.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-neutral-500">
                    No hay usuarios
                  </td>
                </tr>
              ) : (
                data.users.map((user) => (
                  <tr
                    key={user.id}
                    onClick={() => setSelectedId(user.id)}
                    className={cn(
                      "cursor-pointer border-b border-neutral-100 last:border-0 hover:bg-neutral-50",
                      selected?.id === user.id && "bg-neutral-50",
                    )}
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold">
                        {user.firstName} {user.lastName}
                      </p>
                      <p className="text-xs text-neutral-500">{user.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      {user.role === "ADMIN" ? "Admin" : "Cliente"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold",
                          user.isActive
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-neutral-200 text-neutral-700",
                        )}
                      >
                        {user.isActive ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td className="px-4 py-3">{user.ordersCount}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-3 text-sm">
            <p className="text-neutral-500">
              {data.total === 0 ? "0 usuarios" : `${data.from}–${data.to} de ${data.total}`}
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

        {selected ? (
          <aside className="rounded-2xl border border-neutral-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-neutral-500">
              Detalle
            </p>
            <h2 className="mt-1 text-lg font-bold">
              {selected.firstName} {selected.lastName}
            </h2>
            <p className="text-sm text-neutral-600">{selected.email}</p>
            {selected.phone ? (
              <p className="text-sm text-neutral-600">{selected.phone}</p>
            ) : null}
            <dl className="mt-4 space-y-2 text-sm">
              <div>
                <dt className="text-neutral-500">Último acceso</dt>
                <dd>{formatDate(selected.lastLogin)}</dd>
              </div>
              <div>
                <dt className="text-neutral-500">Registro</dt>
                <dd>{formatDate(selected.createdAt)}</dd>
              </div>
            </dl>
            <div className="mt-5 space-y-2">
              <button
                type="button"
                disabled={pending || selected.id === actorId}
                onClick={() =>
                  void patchUser(selected, { role: selected.role === "ADMIN" ? "USER" : "ADMIN" })
                }
                className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-neutral-300 text-xs font-bold uppercase tracking-[0.08em] disabled:opacity-40"
              >
                {selected.role === "ADMIN" ? "Quitar admin" : "Hacer admin"}
              </button>
              <button
                type="button"
                disabled={pending || selected.id === actorId}
                onClick={() => void patchUser(selected, { isActive: !selected.isActive })}
                className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-black text-xs font-bold uppercase tracking-[0.08em] text-white disabled:opacity-40"
              >
                {selected.isActive ? "Desactivar" : "Activar"}
              </button>
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
