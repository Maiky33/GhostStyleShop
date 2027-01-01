"use client";

import { Moon, Sun } from "lucide-react";

import { useTheme } from "@/components/theme/theme-provider";
import { cn } from "@/lib/utils";

type ThemeSettingsProps = {
  title?: string;
  description?: string;
};

export function ThemeSettings({
  title = "Configuración",
  description = "Elige el aspecto de la tienda. El tema se guarda en este dispositivo.",
}: ThemeSettingsProps) {
  const { theme, setTheme } = useTheme();

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-8">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-neutral-500">
        {description}
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setTheme("light")}
          className={cn(
            "flex items-center gap-3 rounded-2xl border px-4 py-4 text-left transition-colors",
            theme === "light"
              ? "border-black bg-neutral-50"
              : "border-neutral-200 hover:bg-neutral-50",
          )}
        >
          <Sun className="size-5" />
          <span>
            <span className="block text-sm font-semibold">Claro</span>
            <span className="text-xs text-neutral-500">
              Fondo blanco
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => setTheme("dark")}
          className={cn(
            "flex items-center gap-3 rounded-2xl border px-4 py-4 text-left transition-colors",
            theme === "dark"
              ? "border-black bg-neutral-50"
              : "border-neutral-200 hover:bg-neutral-50",
          )}
        >
          <Moon className="size-5" />
          <span>
            <span className="block text-sm font-semibold">Oscuro</span>
            <span className="text-xs text-neutral-500">
              Fondo gris oscuro
            </span>
          </span>
        </button>
      </div>
    </div>
  );
}
