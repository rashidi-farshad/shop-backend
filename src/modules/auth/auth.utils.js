import {
  createHmac,
  createHash,
  randomInt,
  timingSafeEqual,
} from "node:crypto";

import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";

export const generateOtp = () => {
  return String(randomInt(100000, 1000000));
};

export const hashOtp = (phone, purpose, otp) => {
  return createHmac("sha256", env.otp.pepper)
    .update(`${phone}:${purpose}:${otp}`)
    .digest("hex");
};

export const compareOtp = (phone, purpose, otp, storedHash) => {
  const inputHash = Buffer.from(hashOtp(phone, purpose, otp), "hex");
  const savedHash = Buffer.from(storedHash, "hex");

  return (
    inputHash.length === savedHash.length &&
    timingSafeEqual(inputHash, savedHash)
  );
};

export const hashRefreshToken = (token) => {
  return createHash("sha256").update(token).digest("hex");
};

export const generateAccessToken = (user) => {
  return jwt.sign(
    {
      sub: String(user.id),
      role: user.role,
      type: "access",
    },
    env.jwt.accessKey,
    {
      expiresIn: env.jwt.accessExpiresIn,
    },
  );
};

export const generateRefreshToken = (user) => {
  return jwt.sign(
    {
      sub: String(user.id),
      type: "refresh",
    },
    env.jwt.refreshKey,
    {
      expiresIn: env.jwt.refreshExpiresIn,
    },
  );
};

export const verifyAccessToken = (token) => {
  return jwt.verify(token, env.jwt.accessKey);
};

export const verifyRefreshToken = (token) => {
  return jwt.verify(token, env.jwt.refreshKey);
};
