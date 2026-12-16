import argon2 from "argon2";

import * as authRepository from "./auth.repository.js";
import {
  generateOtp,
  hashOtp,
  compareOtp,
  hashRefreshToken,
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "./auth.utils.js";

import { sendOtpSms } from "../../integrations/sms/farazSms.js";
import { transaction } from "../../database/transaction.js";
import { AppError } from "../../errors/AppError.js";

const OTP_EXPIRY_MINUTES = 5;
const OTP_MAX_ATTEMPTS = 5;
const OTP_MAX_SENDS = 3;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;

const createSession = async (user, db) => {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  const refreshPayload = verifyRefreshToken(refreshToken);

  await authRepository.createRefreshToken(
    user.id,
    hashRefreshToken(refreshToken),
    new Date(refreshPayload.exp * 1000),
    db,
  );

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      phone: user.phone,
      firstName: user.first_name,
      lastName: user.last_name,
      role: user.role,
    },
  };
};

const ensureOtpRateLimit = async (phone, purpose, db) => {
  await authRepository.lockOtpRateLimit(phone, purpose, db);
  const info = await authRepository.getOtpRateInfo(phone, purpose, db);

  if (info.count >= OTP_MAX_SENDS) {
    throw new AppError("OTP request limit reached. Try again later.", 429);
  }

  if (info.last_sent_at) {
    const elapsed = Date.now() - new Date(info.last_sent_at).getTime();

    if (elapsed < OTP_RESEND_COOLDOWN_MS) {
      throw new AppError("Please wait before requesting another OTP.", 429);
    }
  }
};

const sendOtp = async ({ phone, userId, purpose }) => {
  const otp = generateOtp();
  const otpRecord = await transaction(async (db) => {
    await ensureOtpRateLimit(phone, purpose, db);
    return authRepository.createOtp({
      userId,
      phone,
      codeHash: hashOtp(phone, purpose, otp),
      purpose,
      expiresAt: new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000),
    }, db);
  });

  try {
    await sendOtpSms(phone, otp);
  } catch {
    // Keep failed sends in the rate-limit window, but make their OTP unusable.
    await authRepository.consumeOtp(otpRecord.id);
    throw new AppError("Could not send verification code.", 502);
  }
};

const verifyOtpInsideTransaction = async (phone, purpose, otp, db, userId) => {
  const otpRecord = await authRepository.findValidOtpForUpdate(
    phone,
    purpose,
    db,
  );

  if (
    !otpRecord ||
    otpRecord.attempt_count >= OTP_MAX_ATTEMPTS ||
    otpRecord.user_id !== userId
  ) {
    return false;
  }

  const isValid = compareOtp(phone, purpose, otp, otpRecord.code_hash);

  if (!isValid) {
    await authRepository.incrementOtpAttempt(otpRecord.id, db);
    return false;
  }

  await authRepository.consumeOtp(otpRecord.id, db);
  return true;
};

export const requestRegisterOtp = async (phone) => {
  const existingUser = await authRepository.findUserByPhone(phone);

  if (existingUser) {
    throw new AppError("An account already exists.", 409);
  }

  await sendOtp({
    phone,
    userId: null,
    purpose: "register",
  });

  return { message: "Verification code sent." };
};

export const verifyRegisterOtp = async (data) => {
  const { phone, otp, password, firstName, lastName } = data;

  const passwordHash = await argon2.hash(password);

  const result = await transaction(async (client) => {
    const isValid = await verifyOtpInsideTransaction(
      phone,
      "register",
      otp,
      client,
      null,
    );

    if (!isValid) return null;

    const existingUser = await authRepository.findUserByPhone(phone, client);

    if (existingUser) {
      return { alreadyExists: true };
    }

    const user = await authRepository.createUser(
      {
        phone,
        passwordHash,
        firstName,
        lastName,
      },
      client,
    );

    return createSession(user, client);
  });

  if (!result) {
    throw new AppError("Invalid or expired verification code.", 400);
  }

  if (result.alreadyExists) {
    throw new AppError("An account already exists.", 409);
  }

  return result;
};

export const loginWithPassword = async (phone, password) => {
  const user = await authRepository.findUserByPhone(phone);

  if (!user) {
    throw new AppError("Invalid phone number or password.", 401);
  }

  const isValid = await argon2.verify(user.password_hash, password);

  if (!isValid) {
    throw new AppError("Invalid phone number or password.", 401);
  }

  return transaction((client) => createSession(user, client));
};

export const requestLoginOtp = async (phone) => {
  const user = await authRepository.findUserByPhone(phone);

  if (user) {
    await sendOtp({
      phone,
      userId: user.id,
      purpose: "login",
    });
  }

  return { message: "If the account exists, a code will be sent." };
};

export const verifyLoginOtp = async (phone, otp) => {
  const result = await transaction(async (client) => {
    const user = await authRepository.findUserByPhone(phone, client);

    const isValid = await verifyOtpInsideTransaction(
      phone,
      "login",
      otp,
      client,
      user?.id ?? null,
    );

    if (!user || !isValid) return null;

    return createSession(user, client);
  });

  if (!result) {
    throw new AppError("Invalid or expired verification code.", 400);
  }

  return result;
};

export const refreshSession = async (rawRefreshToken) => {
  if (!rawRefreshToken) {
    throw new AppError("Refresh token is required.", 401);
  }

  let payload;

  try {
    payload = verifyRefreshToken(rawRefreshToken);
  } catch {
    throw new AppError("Invalid or expired refresh token.", 401);
  }

  if (payload.type !== "refresh") {
    throw new AppError("Invalid refresh token.", 401);
  }

  return transaction(async (client) => {
    // Lock the user first to serialize refresh against password changes. Keep
    // this lock order consistent with changePassword to avoid session races.
    const user = await authRepository.findUserByIdForUpdate(payload.sub, client);

    if (!user) {
      throw new AppError("User account not found.", 401);
    }

    const tokenHash = hashRefreshToken(rawRefreshToken);

    const storedToken = await authRepository.findRefreshToken(
      tokenHash,
      client,
    );

    if (!storedToken || String(storedToken.user_id) !== String(payload.sub)) {
      throw new AppError("Invalid or expired refresh token.", 401);
    }

    await authRepository.revokeRefreshToken(tokenHash, client);

    return createSession(user, client);
  });
};

export const logout = async (rawRefreshToken) => {
  if (!rawRefreshToken) return;

  await authRepository.revokeRefreshToken(hashRefreshToken(rawRefreshToken));
};

export const requestPasswordResetOtp = async (phone) => {
  const user = await authRepository.findUserByPhone(phone);

  if (user) {
    await sendOtp({
      phone,
      userId: user.id,
      purpose: "password_reset",
    });
  }

  return { message: "If the account exists, a code will be sent." };
};

export const resetPassword = async (phone, otp, newPassword) => {
  const passwordHash = await argon2.hash(newPassword);

  const result = await transaction(async (client) => {
    const user = await authRepository.findUserByPhone(phone, client);

    const isValid = await verifyOtpInsideTransaction(
      phone,
      "password_reset",
      otp,
      client,
      user?.id ?? null,
    );

    if (!user || !isValid) return false;

    await authRepository.updatePassword(user.id, passwordHash, client);

    await authRepository.revokeAllRefreshTokens(user.id, client);

    return true;
  });

  if (!result) {
    throw new AppError("Invalid or expired verification code.", 400);
  }

  return { message: "Password has been reset successfully." };
};

export const changePassword = async (userId, currentPassword, newPassword) => {
  await transaction(async (client) => {
    const user = await authRepository.findUserByIdForUpdate(userId, client);

    if (!user) {
      throw new AppError("User account not found.", 404);
    }

    const isValid = await argon2.verify(user.password_hash, currentPassword);

    if (!isValid) {
      throw new AppError("Current password is incorrect.", 400);
    }

    const passwordHash = await argon2.hash(newPassword);
    await authRepository.updatePassword(userId, passwordHash, client);

    await authRepository.revokeAllRefreshTokens(userId, client);
  });

  return {
    message: "Password changed successfully. Please log in again.",
  };
};
