"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import type { ApiResponse } from "@/types/api";
import type { AccountProfile } from "@/types/account";

type ProfileFormProps = {
  user: AccountProfile;
};

export function ProfileForm({ user }: ProfileFormProps) {
  const router = useRouter();
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      const response = await fetch("/api/account/profile", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, lastName, phone }),
      });
      const payload = (await response.json()) as ApiResponse<{ user: AccountProfile }>;

      if (!payload.success) {
        setError(payload.message);
        return;
      }

      setSaved(true);
      router.refresh();
    } catch {
      setError("No se pudo guardar la información");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-neutral-200 bg-white p-8"
    >
      <h1 className="text-2xl font-semibold tracking-tight">Información personal</h1>
      <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
        Estos datos se usan en tu cuenta y en los envíos.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Nombres</span>
          <input
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm outline-none focus:border-neutral-400 dark:border-neutral-700 dark:bg-neutral-950"
            required
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Apellidos</span>
          <input
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
            className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm outline-none focus:border-neutral-400 dark:border-neutral-700 dark:bg-neutral-950"
            required
          />
        </label>
        <label className="space-y-1.5 sm:col-span-2">
          <span className="text-sm font-medium">Correo</span>
          <input
            value={user.email}
            readOnly
            className="h-11 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 text-sm text-neutral-500 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-400"
          />
        </label>
        <label className="space-y-1.5 sm:col-span-2">
          <span className="text-sm font-medium">Teléfono</span>
          <input
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="Opcional"
            className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm outline-none focus:border-neutral-400 dark:border-neutral-700 dark:bg-neutral-950"
          />
        </label>
      </div>

      {error ? (
        <p className="mt-4 text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p className="mt-4 text-sm text-emerald-600">Datos guardados.</p>
      ) : null}

      <button
        type="submit"
        disabled={saving}
        className="mt-6 h-11 rounded-xl bg-black px-5 text-sm font-semibold text-white disabled:opacity-60"
      >
        {saving ? "Guardando..." : "Guardar cambios"}
      </button>
    </form>
  );
}
