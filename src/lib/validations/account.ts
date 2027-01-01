import { z } from "zod";

export const MAX_USER_ADDRESSES = 3;

export const profileUpdateSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, "Los nombres son requeridos")
    .max(100, "Los nombres son demasiado largos"),
  lastName: z
    .string()
    .trim()
    .min(1, "Los apellidos son requeridos")
    .max(100, "Los apellidos son demasiado largos"),
  phone: z
    .string()
    .trim()
    .max(20, "El teléfono es demasiado largo")
    .optional()
    .or(z.literal("")),
});

export const addressInputSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, "Pon un nombre a la dirección")
    .max(80, "El nombre es demasiado largo"),
  recipientName: z
    .string()
    .trim()
    .min(1, "El destinatario es requerido")
    .max(150, "El destinatario es demasiado largo"),
  phone: z
    .string()
    .trim()
    .max(20, "El teléfono es demasiado largo")
    .optional()
    .or(z.literal("")),
  street: z
    .string()
    .trim()
    .min(1, "La dirección es requerida")
    .max(200, "La dirección es demasiado larga"),
  city: z
    .string()
    .trim()
    .min(1, "La ciudad es requerida")
    .max(100, "La ciudad es demasiado larga"),
  region: z
    .string()
    .trim()
    .min(1, "El departamento es requerido")
    .max(100, "El departamento es demasiado largo"),
  postalCode: z
    .string()
    .trim()
    .max(20, "El código postal es demasiado largo")
    .optional()
    .or(z.literal("")),
  country: z.string().trim().max(80).optional().default("Colombia"),
  isDefault: z.boolean().optional().default(false),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type AddressInput = z.infer<typeof addressInputSchema>;
