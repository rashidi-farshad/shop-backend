import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import app from "../../src/app.js";

const mocks = vi.hoisted(() => ({
  requestRegisterOtp: vi.fn(),
  verifyRegisterOtp: vi.fn(),
  loginWithPassword: vi.fn(),
  requestLoginOtp: vi.fn(),
  verifyLoginOtp: vi.fn(),
  refreshSession: vi.fn(),
  logout: vi.fn(),
  requestPasswordResetOtp: vi.fn(),
  resetPassword: vi.fn(),
  changePassword: vi.fn(),
}));

vi.mock("../../src/modules/auth/auth.service.js", () => mocks);

// The API test checks route behavior, so token verification is mocked here.
// This keeps the test independent from the project's JWT configuration.
vi.mock("../../src/modules/auth/auth.utils.js", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getRefreshTokenMaxAge: vi.fn(() => 7 * 24 * 60 * 60 * 1000),
    verifyAccessToken: vi.fn(() => ({
      sub: "1",
      role: "customer",
      type: "access",
    })),
  };
});

vi.mock("../../src/middlewares/otpRateLimit.js", () => ({
  default: (_req, _res, next) => next(),
}));

const authData = {
  accessToken: "test-access-token",
  refreshToken: "test-refresh-token",
  user: {
    id: 1,
    phone: "09123456789",
    firstName: "Test",
    lastName: "User",
    role: "customer",
  },
};

const validAccessToken = () => "test-access-token";

beforeEach(() => {
  vi.clearAllMocks();

  mocks.requestRegisterOtp.mockResolvedValue({
    message: "Verification code sent.",
  });
  mocks.verifyRegisterOtp.mockResolvedValue(authData);
  mocks.loginWithPassword.mockResolvedValue(authData);
  mocks.requestLoginOtp.mockResolvedValue({
    message: "If the account exists, a code will be sent.",
  });
  mocks.verifyLoginOtp.mockResolvedValue(authData);
  mocks.refreshSession.mockResolvedValue(authData);
  mocks.logout.mockResolvedValue(undefined);
  mocks.requestPasswordResetOtp.mockResolvedValue({
    message: "If the account exists, a code will be sent.",
  });
  mocks.resetPassword.mockResolvedValue({
    message: "Password has been reset successfully.",
  });
  mocks.changePassword.mockResolvedValue({
    message: "Password changed successfully. Please log in again.",
  });
});

describe("Auth API routes", () => {
  it("requests a registration OTP", async () => {
    const response = await request(app)
      .post("/api/v1/auth/register/request-otp")
      .send({ phone: "09123456789" });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(mocks.requestRegisterOtp).toHaveBeenCalledWith("09123456789");
  });

  it("passes normalized auth values to the service", async () => {
    const response = await request(app)
      .post("/api/v1/auth/register/request-otp")
      .send({ phone: " 09123456789 " });

    expect(response.status).toBe(200);
    expect(mocks.requestRegisterOtp).toHaveBeenCalledWith("09123456789");
  });

  it("rejects an invalid phone number", async () => {
    const response = await request(app)
      .post("/api/v1/auth/register/request-otp")
      .send({ phone: "123" });

    expect(response.status).toBe(400);
    expect(mocks.requestRegisterOtp).not.toHaveBeenCalled();
  });

  it("verifies registration OTP, returns access token and sets refresh cookie", async () => {
    const response = await request(app)
      .post("/api/v1/auth/register/verify-otp")
      .send({
        phone: "09123456789",
        otp: "123456",
        password: "password123",
        firstName: "Test",
        lastName: "User",
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.accessToken).toBe("test-access-token");
    expect(response.headers["set-cookie"]?.join(";")).toContain(
      "refreshToken=",
    );
    expect(response.body.data).not.toHaveProperty("refreshToken");
  });

  it("rejects registration with malformed OTP", async () => {
    const response = await request(app)
      .post("/api/v1/auth/register/verify-otp")
      .send({
        phone: "09123456789",
        otp: "12",
        password: "password123",
      });

    expect(response.status).toBe(400);
    expect(mocks.verifyRegisterOtp).not.toHaveBeenCalled();
  });

  it("logs in with password and sets refresh cookie", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login/password")
      .send({ phone: "09123456789", password: "password123" });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.headers["set-cookie"]?.join(";")).toContain(
      "refreshToken=",
    );
    expect(mocks.loginWithPassword).toHaveBeenCalledWith(
      "09123456789",
      "password123",
    );
  });

  it("requests an OTP for login", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login/request-otp")
      .send({ phone: "09123456789" });

    expect(response.status).toBe(200);
    expect(mocks.requestLoginOtp).toHaveBeenCalledWith("09123456789");
  });

  it("verifies OTP login", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login/verify-otp")
      .send({ phone: "09123456789", otp: "123456" });

    expect(response.status).toBe(200);
    expect(response.body.data.accessToken).toBe("test-access-token");
    expect(response.headers["set-cookie"]?.join(";")).toContain(
      "refreshToken=",
    );
  });

  it("refreshes the session using the refresh cookie", async () => {
    const response = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", "refreshToken=old-refresh-token");

    expect(response.status).toBe(200);
    expect(mocks.refreshSession).toHaveBeenCalledWith("old-refresh-token");
    expect(response.headers["set-cookie"]?.join(";")).toContain(
      "refreshToken=",
    );
  });

  it("rejects cross-origin refresh requests before reading the cookie", async () => {
    const response = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Origin", "https://attacker.example")
      .set("Cookie", "refreshToken=old-refresh-token");

    expect(response.status).toBe(403);
    expect(mocks.refreshSession).not.toHaveBeenCalled();
  });

  it("logs out and clears the refresh cookie", async () => {
    const response = await request(app)
      .post("/api/v1/auth/logout")
      .set("Cookie", "refreshToken=old-refresh-token");

    expect(response.status).toBe(200);
    expect(mocks.logout).toHaveBeenCalledWith("old-refresh-token");
    expect(response.headers["set-cookie"]?.join(";")).toContain(
      "refreshToken=;",
    );
  });

  it("requests password-reset OTP", async () => {
    const response = await request(app)
      .post("/api/v1/auth/password/request-reset-otp")
      .send({ phone: "09123456789" });

    expect(response.status).toBe(200);
    expect(mocks.requestPasswordResetOtp).toHaveBeenCalledWith("09123456789");
  });

  it("resets password and clears refresh cookie", async () => {
    const response = await request(app)
      .post("/api/v1/auth/password/reset")
      .send({
        phone: "09123456789",
        otp: "123456",
        newPassword: "newpassword123",
      });

    expect(response.status).toBe(200);
    expect(mocks.resetPassword).toHaveBeenCalledWith(
      "09123456789",
      "123456",
      "newpassword123",
    );
    expect(response.headers["set-cookie"]?.join(";")).toContain(
      "refreshToken=;",
    );
  });

  it("requires authentication to change password", async () => {
    const response = await request(app)
      .patch("/api/v1/auth/password/change")
      .send({
        currentPassword: "oldpassword",
        newPassword: "newpassword123",
      });

    expect(response.status).toBe(401);
    expect(mocks.changePassword).not.toHaveBeenCalled();
  });

  it("changes password for an authenticated user and clears refresh cookie", async () => {
    const response = await request(app)
      .patch("/api/v1/auth/password/change")
      .set("Authorization", `Bearer ${validAccessToken()}`)
      .send({
        currentPassword: "oldpassword",
        newPassword: "newpassword123",
      });

    expect(response.status).toBe(200);
    expect(mocks.changePassword).toHaveBeenCalledWith(
      1,
      "oldpassword",
      "newpassword123",
    );
    expect(response.headers["set-cookie"]?.join(";")).toContain(
      "refreshToken=;",
    );
  });
});
