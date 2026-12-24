const express = require("express");
const {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
} = require("../controllers/cartController");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

// All cart routes require authentication
router.use(requireAuth);

// GET /api/cart
router.get("/", getCart);

// POST /api/cart
router.post("/", addToCart);

// PATCH /api/cart/:itemId
router.patch("/:itemId", updateCartItem);

// DELETE /api/cart/:itemId
router.delete("/:itemId", removeCartItem);

module.exports = router;
