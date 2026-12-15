import { env } from "./env.js";

export const appConfig = {
  env: env.NODE_ENV,
  port: env.PORT,

  corsOrigin: env.CORS_ORIGIN,

  database: {
    uri: env.DB_URI,
  },

  jwt: {
    accessKey: env.JWT_ACCESS_KEY,
    refreshKey: env.JWT_REFRESH_KEY,
    accessExpiresIn: env.JWT_ACCESS_EXPIRES_IN,
    refreshExpiresIn: env.JWT_REFRESH_EXPIRES_IN,
  },

  otp: {
    pepper: env.OTP_PEPPER,
  },

  farazSms: {
    apiKey: env.FARAZSMS_API_KEY,
    patternCode: env.FARAZSMS_PATTERN_CODE,
    lineNumber: env.FARAZSMS_LINE_NUMBER,
  },
};
