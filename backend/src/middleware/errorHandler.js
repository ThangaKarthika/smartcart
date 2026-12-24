function securityHeaders(req, res, next) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
}

function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, req, res, next) {
  if (err && err.message === "Not allowed by CORS") {
    return res.status(403).json({
      success: false,
      message: "Origin is not allowed by CORS policy",
    });
  }

  console.error("Server error:", err);

  const isProduction = process.env.NODE_ENV === "production";
  return res.status(500).json({
    success: false,
    message: isProduction
      ? "Something went wrong on the server"
      : err.message || "Internal Server Error",
  });
}

module.exports = { securityHeaders, notFoundHandler, errorHandler };
