import { AppError } from "../errors/AppError.js";

const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return next(new AppError("Authentication required.", 401));
  }

  if (req.user.role !== "admin") {
    return next(new AppError("Administrator access required.", 403));
  }

  return next();
};

export default requireAdmin;
