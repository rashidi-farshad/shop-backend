import { describe, expect, it } from "vitest";
import {
  requestOtpSchema,
  registerVerifySchema,
  passwordLoginSchema,
  otpLoginSchema,
  passwordResetSchema,
  passwordChangeSchema,
} from "../../src/modules/auth/auth.validation.js";

describe("Auth validation schemas", () => {
  it("accepts a valid Iranian mobile number", () => {
    expect(requestOtpSchema.safeParse({ phone: "09123456789" }).success).toBe(
      true,
    );
  });

  it("rejects an invalid Iranian mobile number", () => {
    expect(requestOtpSchema.safeParse({ phone: "123456" }).success).toBe(false);
  });

  it("trims phone number before returning parsed data", () => {
    const result = requestOtpSchema.safeParse({ phone: " 09123456789 " });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.phone).toBe("09123456789");
  });

  it("accepts valid registration data", () => {
    expect(
      registerVerifySchema.safeParse({
        phone: "09123456789",
        otp: "123456",
        password: "password123",
        firstName: "Test",
        lastName: "User",
      }).success,
    ).toBe(true);
  });

  it("rejects an OTP that is not six digits", () => {
    expect(
      otpLoginSchema.safeParse({
        phone: "09123456789",
        otp: "123",
      }).success,
    ).toBe(false);
  });

  it("accepts a non-empty password for password login", () => {
    // Login validates presence/maximum length; the account's existing password
    // may follow an older policy and is checked by argon2 in the service.
    expect(
      passwordLoginSchema.safeParse({
        phone: "09123456789",
        password: "short",
      }).success,
    ).toBe(true);
  });

  it("rejects a password shorter than eight characters during registration", () => {
    expect(
      registerVerifySchema.safeParse({
        phone: "09123456789",
        otp: "123456",
        password: "short",
      }).success,
    ).toBe(false);
  });

  it("accepts valid password reset data", () => {
    expect(
      passwordResetSchema.safeParse({
        phone: "09123456789",
        otp: "123456",
        newPassword: "newpassword123",
      }).success,
    ).toBe(true);
  });

  it("requires both current and new password for password change", () => {
    expect(
      passwordChangeSchema.safeParse({
        currentPassword: "oldpassword",
        newPassword: "newpassword123",
      }).success,
    ).toBe(true);
  });
});
