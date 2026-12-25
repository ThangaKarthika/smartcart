const express = require("express");
const {
  getAdminStats,
  getAdminOrders,
  updateOrderStatus,
} = require("../controllers/adminController");
const { requireAuth, requireAdmin } = require("../middleware/authMiddleware");

const router = express.Router();

// Every admin endpoint requires both authentication and ADMIN role
router.use(requireAuth, requireAdmin);

// GET /api/admin/stats
router.get("/stats", getAdminStats);

// GET /api/admin/orders
router.get("/orders", getAdminOrders);

// PATCH /api/admin/orders/:id/status
router.patch("/orders/:id/status", updateOrderStatus);

module.exports = router;
