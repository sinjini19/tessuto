const express = require("express");

const paymentController = require("../controllers/paymentController");
const { requireAuth } = require("../middlewares/auth");

const router = express.Router();

router.use(requireAuth);

router.post("/create-order", paymentController.createPaymentOrder);
router.post("/verify", paymentController.verifyPayment);

module.exports = router;