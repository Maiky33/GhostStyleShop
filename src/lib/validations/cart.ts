import { z } from "zod";

export const addCartItemSchema = z.object({
  slug: z.string().trim().min(1).max(200),
  quantity: z.number().int().min(1).max(99).optional().default(1),
  size: z.string().trim().min(1).max(20).optional(),
  color: z.string().trim().min(1).max(40).optional(),
});

export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(1).max(99),
});

export type AddCartItemInput = z.infer<typeof addCartItemSchema>;
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;
