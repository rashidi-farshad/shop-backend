import { logger } from "../shared/logger.js";
import { errorResponse } from "../shared/apiResponse.js";

export const errorHandler = (error, req, res, next) => {
  const statusCode = error.statusCode || 500;

  if (statusCode >= 500) {
    logger.error({ err: error }, "Internal server error");
  }

  return errorResponse(
    res,
    statusCode,
    error.isOperational ? error.message : "Internal server error",
    error.isOperational ? error.errors : null,
  );
};
