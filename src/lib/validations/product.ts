import { z } from "zod";

const specificationSchema = z.object({
  key: z.string().trim().max(80),
  value: z.string().trim().max(200),
});

function parseMoney(value: unknown) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : Number.NaN;
  }

  if (typeof value !== "string") {
    return value;
  }

  const cleaned = value.replace(/[$\s]/g, "").trim();

  if (!cleaned) {
    return Number.NaN;
  }

  if (cleaned.includes(",") && cleaned.includes(".")) {
    return Number(cleaned.replace(/\./g, "").replace(",", "."));
  }

  if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    return Number(cleaned.replace(/\./g, ""));
  }

  if (cleaned.includes(",")) {
    return Number(cleaned.replace(",", "."));
  }

  return Number(cleaned);
}

export const productInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "El nombre es requerido")
    .max(150, "El nombre es demasiado largo"),
  description: z
    .string()
    .trim()
    .min(1, "La descripción es requerida")
    .max(2000, "La descripción es demasiado larga"),
  price: z.preprocess(
    parseMoney,
    z
      .number({ error: "Ingresa un precio válido" })
      .finite()
      .min(0, "El precio no puede ser negativo")
      .max(99_999_999.99, "El precio es demasiado alto"),
  ),
  stock: z.coerce
    .number({ error: "Ingresa un stock válido" })
    .int("El stock debe ser un número entero")
    .min(0, "El stock no puede ser negativo")
    .max(1_000_000, "El stock es demasiado alto"),
  categoryId: z.string().uuid("Selecciona una categoría"),
  department: z.preprocess(
    (value) => (value === "" || value == null ? "hombre" : value),
    z.enum(["hombre", "mujer", "unisex"]),
  ),
  isActive: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  imageUrl: z.preprocess(
    (value) => (value === "" ? null : value),
    z.string().trim().max(2000).optional().nullable(),
  ),
  galleryUrls: z.array(z.string().trim().min(1).max(2000)).max(12).optional().default([]),
  specifications: z.array(specificationSchema).max(20).optional().default([]),
});

export type ProductInput = z.infer<typeof productInputSchema>;
