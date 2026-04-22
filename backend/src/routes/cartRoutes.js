const express = require("express");

const cartController = require("../controllers/cartController");
const { requireAuth } = require("../middlewares/auth");

const router = express.Router();

router.use(requireAuth);

router.get("/", cartController.getCart);
router.post("/items", cartController.addToCart);
router.patch("/items/:cartItemId", cartController.updateCartItemQuantity);
router.delete("/items/:cartItemId", cartController.removeFromCart);
router.post("/coupon", cartController.applyCoupon);
router.delete("/", cartController.clearCart);

module.exports = router;