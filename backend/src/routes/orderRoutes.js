const express = require("express");
const {
  createOrder,
  getMyOrders,
  getOrderById,
} = require("../controllers/orderController");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

// All order routes require authentication
router.use(requireAuth);

// POST /api/orders (Cash on Delivery Demo checkout)
router.post("/", createOrder);

// GET /api/orders/my-orders (must come before /:id)
router.get("/my-orders", getMyOrders);

// GET /api/orders/:id (owner or ADMIN only)
router.get("/:id", getOrderById);

module.exports = router;
