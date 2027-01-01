"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";

import { MAX_USER_ADDRESSES } from "@/lib/validations/account";
import type { AccountAddress } from "@/types/account";
import type { ApiResponse } from "@/types/api";

type AddressFormState = {
  label: string;
  recipientName: string;
  phone: string;
  street: string;
  city: string;
  region: string;
  postalCode: string;
  isDefault: boolean;
};

const EMPTY_FORM: AddressFormState = {
  label: "Casa",
  recipientName: "",
  phone: "",
  street: "",
  city: "",
  region: "",
  postalCode: "",
  isDefault: false,
};

type AddressesManagerProps = {
  initialAddresses: AccountAddress[];
};

export function AddressesManager({ initialAddresses }: AddressesManagerProps) {
  const router = useRouter();
  const [addresses, setAddresses] = useState(initialAddresses);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AddressFormState>(EMPTY_FORM);
  const [openForm, setOpenForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canAdd = addresses.length < MAX_USER_ADDRESSES;

  function startCreate() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, isDefault: addresses.length === 0 });
    setOpenForm(true);
    setError(null);
  }

  function startEdit(address: AccountAddress) {
    setEditingId(address.id);
    setForm({
      label: address.label,
      recipientName: address.recipientName,
      phone: address.phone ?? "",
      street: address.street,
      city: address.city,
      region: address.region,
      postalCode: address.postalCode ?? "",
      isDefault: address.isDefault,
    });
    setOpenForm(true);
    setError(null);
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const response = await fetch(
        editingId ? `/api/account/addresses/${editingId}` : "/api/account/addresses",
        {
          method: editingId ? "PATCH" : "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        },
      );
      const payload = (await response.json()) as ApiResponse<{ address: AccountAddress }>;

      if (!payload.success) {
        setError(payload.message);
        return;
      }

      setOpenForm(false);
      router.refresh();
      const listResponse = await fetch("/api/account/addresses", { credentials: "include" });
      const listPayload = (await listResponse.json()) as ApiResponse<{
        addresses: AccountAddress[];
      }>;
      if (listPayload.success) {
        setAddresses(listPayload.data.addresses);
      }
    } catch {
      setError("No se pudo guardar la dirección");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);

    try {
      const response = await fetch(`/api/account/addresses/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const payload = (await response.json()) as ApiResponse<{ deleted: boolean }>;

      if (!payload.success) {
        setError(payload.message);
        return;
      }

      setAddresses((current) => current.filter((item) => item.id !== id));
      router.refresh();
    } catch {
      setError("No se pudo eliminar la dirección");
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-neutral-200 bg-white p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Direcciones</h1>
            <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
              Guarda hasta {MAX_USER_ADDRESSES} direcciones. La predeterminada se usará al comprar.
            </p>
          </div>
          <button
            type="button"
            onClick={startCreate}
            disabled={!canAdd}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-black px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            <Plus className="size-4" />
            Agregar
          </button>
        </div>
        {!canAdd ? (
          <p className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">
            Ya tienes {MAX_USER_ADDRESSES} direcciones. Elimina una para agregar otra.
          </p>
        ) : null}
      </div>

      {error ? (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}

      {addresses.length === 0 && !openForm ? (
        <p className="rounded-2xl border border-dashed border-neutral-300 p-8 text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
          Todavía no hay direcciones. Agrega una para usarla en el checkout.
        </p>
      ) : null}

      <div className="grid gap-4">
        {addresses.map((address) => (
          <article
            key={address.id}
            className="rounded-2xl border border-neutral-200 bg-white p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">
                  {address.label}
                  {address.isDefault ? (
                    <span className="ml-2 rounded-full bg-black px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase">
                      Predeterminada
                    </span>
                  ) : null}
                </p>
                <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
                  {address.recipientName}
                  {address.phone ? ` · ${address.phone}` : ""}
                </p>
                <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                  {address.street}
                  <br />
                  {address.city}, {address.region}
                  {address.postalCode ? ` ${address.postalCode}` : ""} · {address.country}
                </p>
              </div>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => startEdit(address)}
                  className="rounded-lg px-3 py-1.5 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(address.id)}
                  className="flex size-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-red-50 hover:text-red-600"
                  aria-label={`Eliminar ${address.label}`}
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {openForm ? (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-neutral-200 bg-white p-6"
        >
          <h2 className="text-lg font-semibold">
            {editingId ? "Editar dirección" : "Nueva dirección"}
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Field
              label="Nombre"
              value={form.label}
              onChange={(value) => setForm((current) => ({ ...current, label: value }))}
              placeholder="Casa, Trabajo..."
              required
            />
            <Field
              label="Destinatario"
              value={form.recipientName}
              onChange={(value) =>
                setForm((current) => ({ ...current, recipientName: value }))
              }
              required
            />
            <Field
              label="Teléfono"
              value={form.phone}
              onChange={(value) => setForm((current) => ({ ...current, phone: value }))}
            />
            <Field
              label="Dirección"
              value={form.street}
              onChange={(value) => setForm((current) => ({ ...current, street: value }))}
              className="sm:col-span-2"
              required
            />
            <Field
              label="Ciudad"
              value={form.city}
              onChange={(value) => setForm((current) => ({ ...current, city: value }))}
              required
            />
            <Field
              label="Departamento"
              value={form.region}
              onChange={(value) => setForm((current) => ({ ...current, region: value }))}
              required
            />
            <Field
              label="Código postal"
              value={form.postalCode}
              onChange={(value) => setForm((current) => ({ ...current, postalCode: value }))}
            />
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(event) =>
                setForm((current) => ({ ...current, isDefault: event.target.checked }))
              }
            />
            Usar como dirección predeterminada
          </label>
          <div className="mt-5 flex gap-2">
            <button
              type="button"
              onClick={() => setOpenForm(false)}
              className="h-10 rounded-xl px-4 text-sm text-neutral-600 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 rounded-xl bg-black px-4 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  className,
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  required?: boolean;
}) {
  return (
    <label className={`space-y-1.5 ${className ?? ""}`}>
      <span className="text-sm font-medium">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm outline-none focus:border-neutral-400 dark:border-neutral-700 dark:bg-neutral-950"
      />
    </label>
  );
}
