import { z } from "zod";

export const adminOrderPatchSchema = z.object({
  status: z.enum(["PREPARING", "SHIPPED", "DELIVERED", "CANCELLED"]),
});
