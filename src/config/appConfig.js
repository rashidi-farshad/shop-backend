import { env } from "./env.js";

export const appConfig = {
  env: env.NODE_ENV,
  port: env.PORT,

  corsOrigin: env.CORS_ORIGIN,

  database: {
    uri: env.DB_URI,
  },
};
