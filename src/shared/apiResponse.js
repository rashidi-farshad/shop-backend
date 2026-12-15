export const successResponse = (
  res,
  data = null,
  statusCode = 200,
  message = "Success",
) => {
  return res.status(statusCode).json({
    success: true,
    status: statusCode,
    message,
    data,
  });
};

export const errorResponse = (
  res,
  statusCode = 500,
  message = "Internal server error",
  errors = null,
) => {
  return res.status(statusCode).json({
    success: false,
    status: statusCode,
    message,
    errors,
  });
};
