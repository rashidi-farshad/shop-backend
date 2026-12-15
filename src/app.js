import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";

import { appConfig } from "./config/appConfig.js";
import { logger } from "./shared/logger.js";
import { notFoundHandler } from "./errors/notFoundHandler.js";
import { errorHandler } from "./errors/errorHandler.js";

const app = express();

// http logger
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

// http security
app.use(helmet());

// cors config
app.use(
  cors({
    origin: appConfig.corsOrigin,
    credentials: true,
  }),
);

// body parser
app.use(express.json({ limit: "10kb" }));

// cookie parser
app.use(cookieParser());

// Health Check
app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "API is running",
  });
});

// not found error handler
app.use(notFoundHandler);

// global error handler
app.use(errorHandler);

export default app;
