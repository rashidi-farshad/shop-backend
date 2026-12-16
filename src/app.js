import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";

import { appConfig } from "./config/appConfig.js";
import { pool } from "./database/pool.js";
import { logger } from "./shared/logger.js";
import apiRoutes from "./routes/index.js";

import { notFoundHandler } from "./errors/notFoundHandler.js";
import { errorHandler } from "./errors/errorHandler.js";

import { swaggerUi, swaggerDocument } from "./config/swagger.js";

const app = express();

// ثبت درخواست‌های HTTP
app.use(
  pinoHttp({
    logger,
    serializers: {
      req: (req) => ({
        method: req.method,
        url: req.url,
      }),
      res: (res) => ({
        statusCode: res.statusCode,
      }),
    },
  }),
);

// تنظیمات امنیتی
app.use(helmet());

app.use(
  cors({
    origin: appConfig.corsOrigin,
    credentials: true,
  }),
);

// پردازش درخواست‌ها
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

// Health Check
app.get("/api/v1/health", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "API is running",
  });
});

app.get("/api/v1/health/ready", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    return res.status(200).json({ success: true, message: "API is ready" });
  } catch {
    return res.status(503).json({
      success: false,
      message: "Database is unavailable",
    });
  }
});

// swagger api document
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// اتصال Routeهای API
app.use("/api/v1", apiRoutes);

// مدیریت خطاها
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
