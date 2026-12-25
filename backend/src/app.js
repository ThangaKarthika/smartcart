const express = require("express");
const cors = require("cors");
const healthRoutes = require("./routes/healthRoutes");
const productRoutes = require("./routes/productRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const authRoutes = require("./routes/authRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");
const adminRoutes = require("./routes/adminRoutes");
const {
  securityHeaders,
  notFoundHandler,
  errorHandler,
} = require("./middleware/errorHandler");

const app = express();

// Hide Express header for basic security
app.disable("x-powered-by");

// Basic security headers (follows SECURITY.md)
app.use(securityHeaders);

// Allow requests only from the configured frontend URL
const allowedOrigin = process.env.FRONTEND_URL || "http://localhost:3000";
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like curl or Postman) or the frontend URL
      if (!origin || origin === allowedOrigin) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

// Parse incoming JSON request bodies
app.use(express.json());

// Routes
app.use("/api/health", healthRoutes);
app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);

// 404 & Error Handlers (must come after routes)
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
