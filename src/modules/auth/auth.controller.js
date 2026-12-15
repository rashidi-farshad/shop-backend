import * as authService from "./auth.service.js";
import { successResponse } from "../../shared/apiResponse.js";
import { appConfig } from "../../config/appConfig.js";

const COOKIE_NAME = "refreshToken";

const cookieOptions = {
  httpOnly: true,
  secure: appConfig.nodeEnv === "production",
  sameSite: "lax",
  path: "/api/v1/auth",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const setRefreshCookie = (res, token) => {
  res.cookie(COOKIE_NAME, token, cookieOptions);
};

const clearRefreshCookie = (res) => {
  const { maxAge, ...options } = cookieOptions;
  res.clearCookie(COOKIE_NAME, options);
};

export const requestRegisterOtp = async (req, res) => {
  const result = await authService.requestRegisterOtp(req.body.phone);
  return successResponse(res, result, 200);
};

export const verifyRegisterOtp = async (req, res) => {
  const result = await authService.verifyRegisterOtp(req.body);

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
  const { phone, password } = req.body;

  const result = await authService.loginWithPassword(phone, password);

  setRefreshCookie(res, result.refreshToken);

  return successResponse(res, {
    accessToken: result.accessToken,
    user: result.user,
  });
};

export const requestLoginOtp = async (req, res) => {
  const result = await authService.requestLoginOtp(req.body.phone);
  return successResponse(res, result);
};

export const verifyLoginOtp = async (req, res) => {
  const { phone, otp } = req.body;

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
  const result = await authService.requestPasswordResetOtp(req.body.phone);

  return successResponse(res, result);
};

export const resetPassword = async (req, res) => {
  const { phone, otp, newPassword } = req.body;

  const result = await authService.resetPassword(phone, otp, newPassword);

  clearRefreshCookie(res);

  return successResponse(res, result);
};

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const result = await authService.changePassword(
    req.user.id,
    currentPassword,
    newPassword,
  );

  clearRefreshCookie(res);

  return successResponse(res, result);
};
