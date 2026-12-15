import { AppError } from "../errors/AppError.js";

export const validate = (schema, property = "body") => {
  return (req, res, next) => {
    const result = schema.safeParse(req[property]);

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));

      return next(new AppError("Validation failed", 400, errors));
    }

    req.validated = req.validated || {};
    req.validated[property] = result.data;

    next();
  };
};
