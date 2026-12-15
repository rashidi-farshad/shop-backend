import pino from "pino";
import { appConfig } from "../config/appConfig.js";

export const logger = pino({
  level: appConfig.env === "production" ? "info" : "debug",

  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "res.headers.set-cookie",
      "password",
      "password_hash",
      "refreshToken",
      "accessToken",
    ],
    censor: "[REDACTED]",
  },
});
