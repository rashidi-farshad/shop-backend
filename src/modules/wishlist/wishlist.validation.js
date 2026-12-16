import { z } from "zod";

export const addWishlistItemSchema = z.object({
  productId: z.coerce.number().int().positive().max(2147483647),
}).strict();

export const wishlistProductIdSchema = z.object({
  productId: z.coerce.number().int().positive().max(2147483647),
});
