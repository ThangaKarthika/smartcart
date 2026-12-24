const express = require("express");
const {
  register,
  login,
  logout,
  getCurrentUser,
} = require("../controllers/authController");
const { requireAuth } = require("../middleware/authMiddleware");
const {
  loginRateLimiter,
  registerRateLimiter,
} = require("../middleware/rateLimit");

const router = express.Router();

// POST /api/auth/register
router.post("/register", registerRateLimiter, register);

// POST /api/auth/login
router.post("/login", loginRateLimiter, login);

// POST /api/auth/logout
router.post("/logout", logout);

// GET /api/auth/me (protected)
router.get("/me", requireAuth, getCurrentUser);

module.exports = router;
