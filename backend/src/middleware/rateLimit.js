const attemptsByKey = new Map();

/**
 * Simple in-memory rate limiter for auth endpoints (follows SECURITY.md).
 * Limits repeated login/register attempts per IP address within a time window.
 */
function createRateLimiter({ windowMs, maxAttempts, message }) {
  return function rateLimitMiddleware(req, res, next) {
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    const record = attemptsByKey.get(key);

    if (!record || now > record.resetAt) {
      attemptsByKey.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (record.count >= maxAttempts) {
      const retryAfterSeconds = Math.ceil((record.resetAt - now) / 1000);
      res.setHeader("Retry-After", String(retryAfterSeconds));
      return res.status(429).json({
        success: false,
        message: message || "Too many attempts. Please try again later.",
      });
    }

    record.count += 1;
    return next();
  };
}

const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxAttempts: 10,
  message: "Too many login attempts. Please wait a few minutes and try again.",
});

const registerRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxAttempts: 10,
  message:
    "Too many registration attempts. Please wait a few minutes and try again.",
});

module.exports = { loginRateLimiter, registerRateLimiter };
