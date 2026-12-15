import { Router } from "express";

import * as authController from "./auth.controller.js";
import * as validation from "./auth.validation.js";

import { validate } from "../../middlewares/validate.js";
import authenticate from "../../middlewares/authenticate.js";

import otpRateLimit from "../../middlewares/otpRateLimit.js";

const router = Router();

// Registration
router.post(
  "/register/request-otp",
  otpRateLimit,
  validate(validation.requestOtpSchema),
  authController.requestRegisterOtp,
);

router.post(
  "/register/verify-otp",
  validate(validation.registerVerifySchema),
  authController.verifyRegisterOtp,
);

// Password login
router.post(
  "/login/password",
  otpRateLimit,
  validate(validation.passwordLoginSchema),
  authController.loginWithPassword,
);

// OTP login
router.post(
  "/login/request-otp",
  otpRateLimit,
  validate(validation.requestOtpSchema),
  authController.requestLoginOtp,
);

router.post(
  "/login/verify-otp",
  validate(validation.otpLoginSchema),
  authController.verifyLoginOtp,
);

// Refresh and logout
router.post("/refresh", authController.refreshSession);
router.post("/logout", authController.logout);

// Password reset
router.post(
  "/password/request-reset-otp",
  otpRateLimit,
  validate(validation.requestOtpSchema),
  authController.requestPasswordResetOtp,
);

router.post(
  "/password/reset",
  validate(validation.passwordResetSchema),
  authController.resetPassword,
);

// Change password (authenticated)
router.patch(
  "/password/change",
  authenticate,
  validate(validation.passwordChangeSchema),
  authController.changePassword,
);

export default router;
