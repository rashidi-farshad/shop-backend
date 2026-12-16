import { z } from "zod";

const positiveId = z.coerce.number().int().positive().max(2147483647);
const quantitySchema = z.number().int().min(1).max(2147483647);

export const addCartItemSchema = z.object({
  variantId: positiveId,
  quantity: quantitySchema,
}).strict();

export const updateCartItemSchema = z.object({
  quantity: quantitySchema,
}).strict();

export const cartItemIdSchema = z.object({ itemId: positiveId });
