const express = require("express");

const orderController = require("../controllers/orderController");
const { requireAuth } = require("../middlewares/auth");

const router = express.Router();

router.use(requireAuth);

router.post("/", orderController.createOrderFromCart);
router.get("/", orderController.listMyOrders);
router.get("/:orderId", orderController.getMyOrder);
router.post("/:orderId/cancel", orderController.cancelMyOrder);

module.exports = router;