import { z } from "zod";

export const adminUserPatchSchema = z
  .object({
    isActive: z.boolean().optional(),
    role: z.enum(["ADMIN", "USER"]).optional(),
  })
  .refine((value) => value.isActive !== undefined || value.role !== undefined, {
    message: "Indica el estado o el rol",
  });

export const categoryInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "El nombre es requerido")
    .max(100, "El nombre es demasiado largo"),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  isActive: z.boolean().optional().default(true),
});

export const couponInputSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, "El código es requerido")
    .max(40, "El código es demasiado largo")
    .regex(/^[A-Za-z0-9_-]+$/, "Usa solo letras, números, guion o guion bajo"),
  description: z.string().trim().max(300).optional().or(z.literal("")),
  type: z.enum(["PERCENT", "FIXED"]),
  value: z.coerce.number().positive("El valor debe ser mayor a 0"),
  minSubtotal: z.coerce.number().min(0, "El mínimo no puede ser negativo"),
  isActive: z.boolean().optional().default(true),
  usageLimit: z.preprocess(
    (value) => (value === "" || value === undefined ? null : value),
    z.coerce.number().int().positive().nullable().optional(),
  ),
}).superRefine((value, ctx) => {
  if (value.type === "PERCENT" && value.value > 100) {
    ctx.addIssue({
      code: "custom",
      path: ["value"],
      message: "El porcentaje no puede ser mayor a 100",
    });
  }
});

export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type CouponInput = z.infer<typeof couponInputSchema>;
