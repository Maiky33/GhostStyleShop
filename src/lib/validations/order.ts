import { z } from "zod";

export const adminOrderPatchSchema = z
  .object({
    status: z.enum(["PREPARING", "SHIPPED", "DELIVERED", "CANCELLED"]).optional(),
    confirmPayment: z.boolean().optional(),
  })
  .refine((value) => value.status !== undefined || value.confirmPayment === true, {
    message: "Indica el estado del pedido o confirma el pago",
  });
