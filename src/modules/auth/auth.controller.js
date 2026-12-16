import * as authService from "./auth.service.js";
import { successResponse } from "../../shared/apiResponse.js";
import { appConfig } from "../../config/appConfig.js";
import { getRefreshTokenMaxAge } from "./auth.utils.js";

const COOKIE_NAME = "refreshToken";

const cookieOptions = {
  httpOnly: true,
  secure: appConfig.env === "production",
  sameSite: "lax",
  path: "/api/v1/auth",
};

const setRefreshCookie = (res, token) => {
  res.cookie(COOKIE_NAME, token, {
    ...cookieOptions,
    maxAge: getRefreshTokenMaxAge(token),
  });
};

const body = (req) => req.validated?.body ?? req.body;

const clearRefreshCookie = (res) => {
  const { maxAge, ...options } = cookieOptions;
  res.clearCookie(COOKIE_NAME, options);
};

export const requestRegisterOtp = async (req, res) => {
  const result = await authService.requestRegisterOtp(body(req).phone);
  return successResponse(res, result, 200);
};

export const verifyRegisterOtp = async (req, res) => {
  const result = await authService.verifyRegisterOtp(body(req));

  setRefreshCookie(res, result.refreshToken);

  return successResponse(
    res,
    {
      accessToken: result.accessToken,
      user: result.user,
    },
    201,
  );
};

export const loginWithPassword = async (req, res) => {
  const { phone, password } = body(req);

  const result = await authService.loginWithPassword(phone, password);

  setRefreshCookie(res, result.refreshToken);

  return successResponse(res, {
    accessToken: result.accessToken,
    user: result.user,
  });
};

export const requestLoginOtp = async (req, res) => {
  const result = await authService.requestLoginOtp(body(req).phone);
  return successResponse(res, result);
};

export const verifyLoginOtp = async (req, res) => {
  const { phone, otp } = body(req);

  const result = await authService.verifyLoginOtp(phone, otp);

  setRefreshCookie(res, result.refreshToken);

  return successResponse(res, {
    accessToken: result.accessToken,
    user: result.user,
  });
};

export const refreshSession = async (req, res) => {
  const result = await authService.refreshSession(req.cookies?.[COOKIE_NAME]);

  setRefreshCookie(res, result.refreshToken);

  return successResponse(res, {
    accessToken: result.accessToken,
    user: result.user,
  });
};

export const logout = async (req, res) => {
  await authService.logout(req.cookies?.[COOKIE_NAME]);

  clearRefreshCookie(res);

  return successResponse(res, {
    message: "Logged out successfully.",
  });
};

export const requestPasswordResetOtp = async (req, res) => {
  const result = await authService.requestPasswordResetOtp(body(req).phone);

  return successResponse(res, result);
};

export const resetPassword = async (req, res) => {
  const { phone, otp, newPassword } = body(req);

  const result = await authService.resetPassword(phone, otp, newPassword);

  clearRefreshCookie(res);

  return successResponse(res, result);
};

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = body(req);

  const result = await authService.changePassword(
    req.user.id,
    currentPassword,
    newPassword,
  );

  clearRefreshCookie(res);

  return successResponse(res, result);
};
