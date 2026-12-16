import { z } from "zod";

const iranianPhone = z
  .string()
  .trim()
  .regex(/^09\d{9}$/, "Invalid Iranian mobile number.");
const addressId = z.string().regex(/^[1-9]\d*$/, "Invalid address ID.");

export const addressIdSchema = z.object({ addressId });

export const createAddressSchema = z
  .object({
    recipientName: z.string().trim().min(2).max(150),
    recipientPhone: iranianPhone,
    province: z.string().trim().min(2).max(100),
    city: z.string().trim().min(2).max(100),
    postalCode: z
      .string()
      .trim()
      .regex(/^\d{10}$/, "Postal code must contain 10 digits."),
    fullAddress: z.string().trim().min(10).max(2000),
    plaque: z.string().trim().max(20).optional(),
    unit: z.string().trim().max(20).optional(),
    isDefault: z.boolean().optional(),
  })
  .strict();

export const updateAddressSchema = createAddressSchema
  .omit({ isDefault: true })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one address field must be provided.",
  });
