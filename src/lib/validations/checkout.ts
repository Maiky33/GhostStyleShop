import { z } from "zod";

export const checkoutSchema = z.object({
  recipientName: z
    .string()
    .trim()
    .min(1, "El nombre completo es requerido")
    .max(150),
  phone: z.string().trim().min(7, "El teléfono es requerido").max(20),
  street: z.string().trim().min(1, "La dirección es requerida").max(200),
  city: z.string().trim().min(1, "La ciudad es requerida").max(100),
  region: z.string().trim().min(1, "El departamento es requerido").max(100),
  postalCode: z.string().trim().max(20).optional().or(z.literal("")),
  saveAddress: z.boolean().optional().default(false),
  paymentMethod: z.enum(["card", "pse"]),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
