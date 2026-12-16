import { appConfig } from "../config/appConfig.js";
import { AppError } from "../errors/AppError.js";

const requireSameOrigin = (req, res, next) => {
  const origin = req.get("origin");

  // Browser requests that carry the refresh cookie include Origin. Reject
  // cross-origin requests; non-browser clients may omit it.
  if (origin && origin !== new URL(appConfig.corsOrigin).origin) {
    return next(new AppError("Cross-origin request rejected.", 403));
  }

  return next();
};

export default requireSameOrigin;
