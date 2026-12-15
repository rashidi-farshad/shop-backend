import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";

import { appConfig } from "./config/appConfig.js";
import { notFoundHandler } from "./errors/notFoundHandler.js";
import { errorHandler } from "./errors/errorHandler.js";

const app = express();

// http security
app.use(helmet());

// cors config
app.use(
  cors({
    origin: appConfig.corsOrigin,
    credentials: true,
  }),
);

// body parsing
app.use(express.json({ limit: "10kb" }));

// cookie parser
app.use(cookieParser());

// routes
app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "API is running",
  });
});

// not found error
app.use(notFoundHandler);

// global error handler
app.use(errorHandler);

export default app;
