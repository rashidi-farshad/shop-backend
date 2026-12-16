import { createHash } from "node:crypto";
import { pool } from "../database/pool.js";

const WINDOW_MINUTES = 15;
const REQUEST_LIMIT = 10;

const otpRateLimit = async (req, res, next) => {
  try {
    const ipKey = createHash("sha256")
      .update(
        `${req.ip || req.socket.remoteAddress || "unknown"}:${req.baseUrl}${req.path}`,
      )
      .digest("hex");
    const { rows } = await pool.query(
      `INSERT INTO api_rate_limits (key, window_started_at, hit_count)
       VALUES ($1, NOW(), 1)
       ON CONFLICT (key) DO UPDATE SET
         window_started_at = CASE
           WHEN api_rate_limits.window_started_at <= NOW() - INTERVAL '15 minutes'
             THEN NOW()
           ELSE api_rate_limits.window_started_at
         END,
         hit_count = CASE
           WHEN api_rate_limits.window_started_at <= NOW() - INTERVAL '15 minutes'
             THEN 1
           ELSE api_rate_limits.hit_count + 1
         END
       RETURNING window_started_at, hit_count`,
      [ipKey],
    );

    const { window_started_at: startedAt, hit_count: hitCount } = rows[0];
    const resetAt = new Date(
      new Date(startedAt).getTime() + WINDOW_MINUTES * 60_000,
    );
    const remaining = Math.max(0, REQUEST_LIMIT - hitCount);
    res.set("RateLimit-Limit", String(REQUEST_LIMIT));
    res.set("RateLimit-Remaining", String(remaining));
    res.set(
      "RateLimit-Reset",
      String(Math.ceil((resetAt.getTime() - Date.now()) / 1000)),
    );

    if (hitCount > REQUEST_LIMIT) {
      res.set(
        "Retry-After",
        String(Math.max(1, Math.ceil((resetAt.getTime() - Date.now()) / 1000))),
      );
      return res.status(429).json({
        success: false,
        message: "Too many requests. Try again later.",
      });
    }

    // Opportunistic cleanup bounds storage without a separate scheduler.
    if (hitCount === 1 && Math.random() < 0.01) {
      await pool.query(
        "DELETE FROM api_rate_limits WHERE window_started_at < NOW() - INTERVAL '1 day'",
      );
    }

    return next();
  } catch (error) {
    return next(error);
  }
};

export default otpRateLimit;
