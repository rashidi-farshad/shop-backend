import { z } from "zod";

const phoneSchema = z
  .string()
  .trim()
  .regex(/^09\d{9}$/, "Invalid Iranian mobile number.");

const otpSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "OTP must contain 6 digits.");

const passwordSchema = z.string().min(8).max(128);

export const requestOtpSchema = z.object({
  phone: phoneSchema,
});

export const registerVerifySchema = z.object({
  phone: phoneSchema,
  otp: otpSchema,
  password: passwordSchema,
  firstName: z.string().trim().min(2).max(100).optional(),
  lastName: z.string().trim().min(2).max(100).optional(),
});

export const passwordLoginSchema = z.object({
  phone: phoneSchema,
  password: z.string().min(1).max(128),
});

export const otpLoginSchema = z.object({
  phone: phoneSchema,
  otp: otpSchema,
});

export const passwordResetSchema = z.object({
  phone: phoneSchema,
  otp: otpSchema,
  newPassword: passwordSchema,
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: passwordSchema,
});
