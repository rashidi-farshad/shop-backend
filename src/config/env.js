import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  PORT: z.coerce.number().int().positive().default(5000),

  DB_URI: z.string().min(1, "DB_URI is required"),

  CORS_ORIGIN: z.url().default("http://localhost:3000"),

  JWT_ACCESS_KEY: z.string().min(32),
  JWT_REFRESH_KEY: z.string().min(32),

  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),

  OTP_PEPPER: z.string().min(32),

  FARAZSMS_API_KEY: z.string().min(1),
  FARAZSMS_PATTERN_CODE: z.string().min(1),
  FARAZSMS_LINE_NUMBER: z.string().min(1),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error("Invalid environment variables:");
  console.error(z.treeifyError(parsedEnv.error));
  process.exit(1);
}

export const env = parsedEnv.data;
