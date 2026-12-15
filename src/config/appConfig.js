import { env } from "./env.js";

export const appConfig = {
  env: env.NODE_ENV,
  port: env.PORT,

  database: {
    uri: env.DB_URI,
  },

  corsOrigin: env.CORS_ORIGIN,
};
