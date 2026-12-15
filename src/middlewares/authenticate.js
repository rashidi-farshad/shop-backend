import { verifyAccessToken } from "../modules/auth/auth.utils.js";
import { AppError } from "../errors/AppError.js";

const authenticate = (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    throw new AppError("Authentication required.", 401);
  }

  const token = authorization.split(" ")[1];

  try {
    const payload = verifyAccessToken(token);

    if (payload.type !== "access") {
      throw new Error("Invalid token type.");
    }

    req.user = {
      id: Number(payload.sub),
      role: payload.role,
    };

    next();
  } catch {
    next(new AppError("Invalid or expired access token.", 401));
  }
};

export default authenticate;
